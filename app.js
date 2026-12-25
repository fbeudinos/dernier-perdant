const $ = (id) => document.getElementById(id);
const STORE = "dernier-perdant-v1";
const SETTINGS = "dernier-perdant-settings-v1";
let game = null;
let history = [];
let settings = { alarm: true };
let dialogAction = null;
let toastTimer = null;

const views = ["homeView","setupView","gameView","detailView","finishedView","historyView","settingsView"];
function showView(id) {
  views.forEach(v => $(v).classList.toggle("hidden", v !== id));
  window.scrollTo(0,0);
  if (id === "homeView") refreshHome();
  if (id === "historyView") renderHistory();
}
function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || "{}");
    game = saved.active || null;
    history = Array.isArray(saved.history) ? saved.history : [];
    settings = {...settings, ...(JSON.parse(localStorage.getItem(SETTINGS) || "{}"))};
  } catch(e) { game = null; history = []; }
  $("alarmToggle").checked = !!settings.alarm;
}
function persist() {
  localStorage.setItem(STORE, JSON.stringify({active:game, history}));
  localStorage.setItem(SETTINGS, JSON.stringify(settings));
}
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2300);
}
function ask(title, message, confirmText, action) {
  $("dialogTitle").textContent = title;
  $("dialogMessage").textContent = message;
  $("dialogConfirm").textContent = confirmText || "Confirmer";
  dialogAction = action;
  $("messageDialog").showModal();
}
$("dialogCancel").addEventListener("click", () => $("messageDialog").close());
$("dialogConfirm").addEventListener("click", () => {
  $("messageDialog").close();
  if (dialogAction) dialogAction();
  dialogAction = null;
});
function refreshHome() {
  $("resumeBtn").classList.toggle("hidden", !game);
}
function buildNameFields() {
  const count = Number($("playerCount").value);
  const old = [...$("playerNames").querySelectorAll("input")].map(x => x.value);
  $("playerNames").innerHTML = "";
  for (let i=0;i<count;i++) {
    const wrap = document.createElement("div");
    wrap.className = "name-field";
    const label = document.createElement("label");
    label.htmlFor = `player-${i}`;
    label.textContent = `Joueur ${i+1}`;
    const input = document.createElement("input");
    input.type = "text"; input.id = `player-${i}`; input.maxLength = 24;
    input.placeholder = `Nom du joueur ${i+1}`;
    input.value = old[i] || `Joueur ${i+1}`;
    input.autocomplete = "off";
    wrap.append(label,input);
    $("playerNames").append(wrap);
  }
}
function beginSetup() {
  $("limitInput").value = 100;
  $("playerCount").value = "2";
  buildNameFields();
  showView("setupView");
}
function startGame() {
  const limit = Number($("limitInput").value);
  const names = [...$("playerNames").querySelectorAll("input")].map(x => x.value.trim());
  if (!Number.isInteger(limit) || limit < 1) return toast("Indique un maximum supérieur à zéro.");
  if (names.some(n => !n)) return toast("Renseigne le nom de chaque joueur.");
  if (new Set(names.map(n => n.toLocaleLowerCase())).size !== names.length) return toast("Utilise un nom différent pour chaque joueur.");
  if (game && game.rounds.length) {
    ask("Remplacer la partie en cours ?", "La partie actuellement sauvegardée sera abandonnée. Continuer ?", "Remplacer", () => createGame(limit,names));
  } else createGame(limit,names);
}
function createGame(limit,names) {
  game = {id:Date.now(), createdAt:new Date().toISOString(), limit, players:names.map((name,i)=>({id:i,name})), rounds:[], status:"active"};
  persist(); renderGame(); showView("gameView");
}
function totals() {
  return game.players.map((p,i) => game.rounds.reduce((sum,r)=>sum+(Number(r.points[i])||0),0));
}
function renderGame() {
  if (!game) return showView("homeView");
  const sums = totals();
  const next = game.rounds.length+1;
  $("roundLabel").textContent = `Manche ${next}`;
  $("entryTitle").textContent = `Points de la manche ${next}`;
  $("limitLabel").textContent = game.limit;
  $("scoreCards").innerHTML = "";
  game.players.forEach((p,i)=>{
    const val=sums[i], pct=Math.min(100,Math.max(0,val/game.limit*100));
    const card=document.createElement("div");
    card.className="score-card"+(val>=game.limit?" over":"");
    card.innerHTML=`<div class="score-name"></div><div class="score-value">${val}</div><div class="score-progress"><span style="width:${pct}%"></span></div>`;
    card.querySelector(".score-name").textContent=p.name;
    $("scoreCards").append(card);
  });
  $("roundInputs").innerHTML="";
  game.players.forEach((p,i)=>{
    const row=document.createElement("div"); row.className="round-row";
    const label=document.createElement("label"); label.htmlFor=`points-${i}`; label.textContent=p.name;
    const input=document.createElement("input"); input.id=`points-${i}`; input.type="number"; input.min="0"; input.step="1"; input.value="0"; input.inputMode="numeric"; input.setAttribute("aria-label",`Points de ${p.name}`);
    row.append(label,input); $("roundInputs").append(row);
  });
  $("undoBtn").disabled = game.rounds.length===0;
  $("undoBtn").style.opacity = game.rounds.length===0?".45":"1";
}
function validateRound() {
  const points = game.players.map((p,i)=>Number($(`points-${i}`).value));
  if (points.some(v=>!Number.isInteger(v)||v<0)) return toast("Les points doivent être des nombres entiers positifs ou nuls.");
  if (points.every(v=>v===0)) return toast("Saisis au moins un point pour valider la manche.");
  game.rounds.push({points, at:new Date().toISOString()});
  const sums=totals();
  const losers=game.players.map((p,i)=>({name:p.name,score:sums[i]})).filter(x=>x.score>=game.limit);
  if (losers.length) {
    game.status="finished"; game.finishedAt=new Date().toISOString(); game.losers=losers;
    history.unshift(JSON.parse(JSON.stringify(game)));
    game=null;
    persist();
    if(settings.alarm) playAlarm();
    renderFinished(history[0]);
    showView("finishedView");
  } else {
    persist(); renderGame(); toast("Manche enregistrée.");
  }
}
function playAlarm() {
  try {
    const Ctx=window.AudioContext||window.webkitAudioContext;
    const ctx=new Ctx();
    [0,1,2].forEach(i=>{
      const osc=ctx.createOscillator(), gain=ctx.createGain();
      osc.type="sine"; osc.frequency.value=[660,880,660][i];
      gain.gain.setValueAtTime(.0001,ctx.currentTime+i*.22);
      gain.gain.exponentialRampToValueAtTime(.22,ctx.currentTime+i*.22+.025);
      gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+i*.22+.18);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(ctx.currentTime+i*.22); osc.stop(ctx.currentTime+i*.22+.2);
    });
    setTimeout(()=>ctx.close(),1100);
  } catch(e) {}
}
function renderFinished(g) {
  const losers=g.losers || [];
  const box=$("loserResult"); box.innerHTML="";
  const title=document.createElement("div"); title.className="eyebrow"; title.textContent=losers.length>1?"JOUEURS AYANT ATTEINT LE MAXIMUM":"LE PERDANT";
  const names=document.createElement("div"); names.className="loser-name"; names.textContent=losers.map(x=>x.name).join(" / ");
  const score=document.createElement("div"); score.className="loser-score"; score.textContent=losers.map(x=>x.score).join(" / ");
  const suffix=document.createElement("div"); suffix.textContent=`Maximum fixé : ${g.limit} points`;
  box.append(title,names,score,suffix);
  $("finalScores").innerHTML="";
  g.players.forEach((p,i)=>{
    const row=document.createElement("div"); row.className="final-score-row";
    const name=document.createElement("span"); name.textContent=p.name;
    const val=document.createElement("strong"); val.textContent=g.rounds.reduce((s,r)=>s+r.points[i],0);
    row.append(name,val); $("finalScores").append(row);
  });
  $("finishedDetailBtn").onclick=()=>{ renderDetail(g); showView("detailView"); $("detailView").querySelector(".back-btn").dataset.back="finishedView"; };
  $("newAfterFinishBtn").onclick=beginSetup;
  $("historyAfterFinishBtn").onclick=()=>showView("historyView");
}
function renderDetail(g=game) {
  if (!g) return;
  const wrap=$("detailTableWrap"); wrap.innerHTML="";
  if (!g.rounds.length) { wrap.textContent="Aucune manche enregistrée."; return; }
  const table=document.createElement("table");
  const thead=document.createElement("thead"), hr=document.createElement("tr");
  ["Manche",...g.players.map(p=>p.name)].forEach(t=>{const th=document.createElement("th"); th.textContent=t; hr.append(th);});
  thead.append(hr); table.append(thead);
  const body=document.createElement("tbody");
  g.rounds.forEach((r,i)=>{
    const tr=document.createElement("tr");
    const th=document.createElement("td"); th.textContent=`${i+1}`; tr.append(th);
    r.points.forEach(v=>{const td=document.createElement("td"); td.textContent=v; tr.append(td);});
    body.append(tr);
  });
  const total=document.createElement("tr"); total.className="total-row";
  const first=document.createElement("td"); first.textContent="Cumul"; total.append(first);
  g.players.forEach((p,i)=>{const td=document.createElement("td"); td.textContent=g.rounds.reduce((s,r)=>s+r.points[i],0); total.append(td);});
  body.append(total); table.append(body); wrap.append(table);
}
function undoRound() {
  if (!game || !game.rounds.length) return;
  ask("Annuler la dernière manche ?", "Les points de la dernière manche seront retirés. Cette action ne peut pas être annulée.", "Annuler la manche", ()=>{
    game.rounds.pop(); persist(); renderGame(); toast("Dernière manche retirée.");
  });
}
function renderHistory() {
  const wrap=$("historyList"); wrap.innerHTML="";
  if (!history.length) { wrap.innerHTML='<div class="empty">Aucune partie terminée pour le moment.</div>'; $("clearHistoryBtn").classList.add("hidden"); return; }
  $("clearHistoryBtn").classList.remove("hidden");
  history.forEach((g,index)=>{
    const item=document.createElement("div"); item.className="history-item";
    const top=document.createElement("div"); top.className="history-top";
    const date=document.createElement("div"); date.className="history-date"; date.textContent=new Date(g.finishedAt||g.createdAt).toLocaleString("fr-FR");
    const count=document.createElement("strong"); count.textContent=`${g.rounds.length} manche(s)`;
    top.append(date,count);
    const loser=document.createElement("div"); loser.className="history-loser"; loser.textContent=`Perdant : ${(g.losers||[]).map(x=>`${x.name} (${x.score})`).join(", ")}`;
    const info=document.createElement("div"); info.className="subtle"; info.textContent=`Maximum : ${g.limit} · ${g.players.length} joueurs`;
    const detail=document.createElement("button"); detail.className="secondary"; detail.textContent="Voir le détail";
    detail.addEventListener("click",()=>{renderDetail(g); $("detailView").querySelector(".back-btn").dataset.back="historyView"; showView("detailView");});
    item.append(top,loser,info,detail); wrap.append(item);
  });
}
function resumeGame() { if (!game) return; renderGame(); showView("gameView"); }
function saveExit() { persist(); showView("homeView"); toast("Partie sauvegardée."); }
function clearHistory() {
  ask("Effacer tout l'historique ?", "Toutes les parties terminées seront définitivement supprimées. La partie en cours, si elle existe, sera conservée.", "Tout effacer", ()=>{
    history=[]; persist(); renderHistory(); toast("Historique effacé.");
  });
}
$("newGameBtn").addEventListener("click",beginSetup);
$("resumeBtn").addEventListener("click",resumeGame);
$("historyBtn").addEventListener("click",()=>showView("historyView"));
$("settingsBtn").addEventListener("click",()=>showView("settingsView"));
$("playerCount").addEventListener("change",buildNameFields);
$("startGameBtn").addEventListener("click",startGame);
$("validateRoundBtn").addEventListener("click",validateRound);
$("detailBtn").addEventListener("click",()=>{renderDetail(); showView("detailView");});
$("undoBtn").addEventListener("click",undoRound);
$("saveExitBtn").addEventListener("click",saveExit);
$("clearHistoryBtn").addEventListener("click",clearHistory);
$("alarmToggle").addEventListener("change",e=>{settings.alarm=e.target.checked; persist(); toast(settings.alarm?"Alarme activée.":"Alarme désactivée.");});
document.querySelectorAll("[data-back]").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.back)));
window.addEventListener("beforeunload",persist);
loadData();
refreshHome();
buildNameFields();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
