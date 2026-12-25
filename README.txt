LE DERNIER PERDANT — Application web installable

CONTENU
- index.html : structure de l'application
- styles.css : interface adaptée au téléphone
- app.js : règles du jeu et sauvegarde locale
- manifest.webmanifest : informations d'installation
- sw.js : fonctionnement hors connexion
- icon.svg : icône

PUBLICATION GRATUITE AVEC GITHUB PAGES
1. Crée un compte sur https://github.com si tu n'en as pas.
2. Crée un nouveau dépôt public, par exemple "dernier-perdant".
3. Dans le dépôt, utilise "Add file" > "Upload files".
4. Décompresse ce ZIP sur ton ordinateur et dépose TOUS les fichiers contenus dans le dossier (pas le dossier lui-même) à la racine du dépôt.
5. Valide avec "Commit changes".
6. Va dans Settings > Pages.
7. Dans "Build and deployment", choisis "Deploy from a branch".
8. Choisis la branche "main" et le dossier "/ (root)", puis Save.
9. Attends quelques minutes. GitHub affichera une adresse du type :
   https://TON-PSEUDO.github.io/dernier-perdant/

INSTALLATION SUR PIXEL 7
1. Ouvre l'adresse dans Google Chrome.
2. Ouvre le menu ⋮ de Chrome.
3. Choisis "Installer l'application" (ou "Ajouter à l'écran d'accueil").
4. Confirme.

PARTAGE
Envoie simplement la même adresse à ton ami. Il pourra installer l'application sur son téléphone.

IMPORTANT — DONNÉES
Les scores, parties en cours et historiques sont enregistrés dans le stockage local du navigateur/appareil.
Ils ne sont pas envoyés à GitHub et ne sont pas synchronisés entre téléphones.
Ne vide pas les données du navigateur ou de l'application si tu souhaites conserver l'historique.
Une désinstallation ou un effacement des données peut supprimer les parties enregistrées.
Pour l'instant, il n'y a pas de fonction d'export/restauration des historiques.

RÈGLE EN CAS D'ÉGALITÉ
Si plusieurs joueurs atteignent ou dépassent le maximum à la même manche, ils sont tous signalés comme perdants, car les points d'une manche sont saisis simultanément et l'application ne peut pas déterminer lequel l'a atteint en premier.
