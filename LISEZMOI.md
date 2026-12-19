# 🎤 Le Grand Quiz de Maël — mode d'emploi

## Comment ça marche
- **Écran principal** (PC branché sur la télé) : `https://lebonperrin.github.io/TheBigGame/`
  Il affiche le jeu, joue la musique via ton Spotify et fait parler l'animateur.
- **Joueurs** : ils scannent le QR code affiché sur la télé, tapent leur prénom et jouent sur leur téléphone. Aucune appli à installer.
- **Télécommande admin** : bouton « 📱 Télécommande » dans la salle d'attente. Tu scannes le QR code avec ton téléphone et tu tapes le code admin (`codeAdmin` dans contenu.js).
- Les appareils se connectent directement entre eux, il te faut seulement internet. Tu n'as aucun serveur à payer.

## 1. Mettre le jeu en ligne (GitHub Pages, gratuit), environ 5 minutes
1. Sur github.com : **New repository**, nom `quiz-anniversaire`, en **Public**.
2. **Add file › Upload files** : glisse **tout le contenu** du dossier (index.html, app.js, style.css, contenu.js, les dossiers js/, images/ et audio/).
3. **Settings › Pages** : Source = *Deploy from a branch*, Branch = `main` / `(root)`, puis Save.
4. Après une minute environ, ton jeu est en ligne à `https://lebonperrin.github.io/TheBigGame/`.

## 2. Brancher Spotify, environ 5 minutes
1. Va sur https://developer.spotify.com/dashboard et clique sur **Create app**.
2. Remplis :
   - App name : `Quiz anniversaire` (ce que tu veux)
   - **Redirect URI** : `https://lebonperrin.github.io/TheBigGame/` (exactement l'adresse du jeu, avec le `/` final)
   - Coche **Web API** et **Web Playback SDK**
3. Copie le **Client ID** et colle-le dans `contenu.js` → `spotifyClientId: "..."`, puis re-uploade contenu.js.
4. Sur l'écran principal, clique sur **🎵 Spotify : se connecter** et connecte-toi avec ton compte Premium.
5. Clique sur **🎧 Vérifier les musiques**. Chaque morceau est recherché automatiquement, et le bouton « ▶ 8 s » te permet d'écouter le début de l'extrait pour régler les timecodes.
   - Si la musique ne sort pas du navigateur, ouvre l'appli Spotify sur le PC et choisis-la avec « 🔈 Choisir la sortie Spotify ».
   - Si la recherche trouve la mauvaise version (live, remix…), ajoute dans contenu.js `lien: "https://open.spotify.com/track/..."` (dans Spotify : clic droit sur le titre › Partager › Copier le lien).

> Spotify limite les applis perso à 5 comptes, mais seul **ton** compte se connecte : tes potes ne touchent pas à Spotify.
> Plan B sans Spotify : mets des MP3 dans `audio/` et écris `fichier: "audio/titre.mp3"` à la place de artiste/titre.

## 3. Tout paramétrer depuis le PC : « ✏️ Paramètres du jeu »
En bas de l'écran d'accueil, ce bouton ouvre l'éditeur. Tout y est enregistré automatiquement dans le navigateur du PC.
- **Réglages généraux** : titre, code de la télécommande, temps par question, durée des extraits, points.
- **Voix de l'animateur** : enregistre ta voix (⏺) ou importe un fichier pour l'accueil et la conclusion. Un enregistrement remplace toujours la voix de synthèse. Chaque intro de manche et chaque question a aussi son bouton ⏺.
- **Manches** : ajouter, supprimer, réordonner, choisir le thème visuel et les points ×2 ou ×3.
- **Questions** : type (choix, écrit, buzzer, estimation), média (musique, émojis, image), réponses, temps.
- **Musique** : 🔎 cherche un morceau sur Spotify, ▶ écoute, −5 s / +5 s, ou « 📍 Départ = maintenant » pendant l'écoute pour fixer le timecode.
- **🪄 Générateur** : choisis un style (une trentaine, films compris), une époque et un nombre, et il crée les questions automatiquement, avec les mauvaises réponses.
- **Images** : choisis ta photo et l'effet. « Pixelisé → net » : l'image part en gros pixels et devient nette pendant le chrono. « Zoomé → dézoom » : clique sur l'image pour fixer le point de départ. Combine avec « Buzzer » (réponse à voix haute) ou « Réponse écrite ».
- **💾 Exporter une sauvegarde** : fais-le régulièrement ! Le contenu vit dans le navigateur du PC. Si tu changes de PC ou de navigateur, importe ta sauvegarde.

## 3 bis. (Avancé) Le contenu par défaut : contenu.js
Tout se règle dans ce fichier : manches, questions, réponses, timecodes, thèmes, textes de l'animateur. Les explications se trouvent en haut du fichier.
- `debut: "1:05"` correspond au moment où l'extrait démarre (souvent au refrain, ou juste avant pour que ce soit plus dur).
- `theme:` peut valoir `fete`, `retro`, `jazz`, `nature`, `manga`, `mystere` ou `battle`.
- Image zoomée : mets ta photo dans `images/`, puis règle `zoomX` / `zoomY` (le point de départ du zoom, en %) et `zoomDepart` (le grossissement de départ).
- La 3ᵉ question de la manche « La région et moi » est à compléter avec tes questions perso.
- Les points : 1000 au maximum par question, moins si on répond lentement. En estimation, le plus proche gagne et la réponse exacte donne un bonus. En finale, tous les points sont ×2.

## 4. La voix de l'animateur
- Par défaut, la **voix off est coupée** (tu animes à l'oral). Pour la réactiver : Paramètres › Voix de l'animateur › décoche « Couper complètement la voix off ».
- Par défaut, c'est la synthèse vocale du navigateur qui lit l'accueil, l'intro de chaque manche, les questions sans musique et la conclusion. Les textes se trouvent dans contenu.js (`accueil`, `intro`, `conclusion`).
- **Utilise Microsoft Edge sur le PC** : il propose des voix françaises « Natural » beaucoup plus chaleureuses (par exemple Henri ou Rémy). Le bouton « 🗣️ Tester la voix » te dit quelle voix est utilisée, et tu peux en forcer une avec `voix: { nom: "Henri" }`.
- Pour une vraie voix d'animateur : enregistre-toi (ou un pote à la voix grave 😉), ou génère les intros avec un service de voix de synthèse en choisissant une voix chaleureuse de leur catalogue. Mets ensuite les MP3 dans `audio/` et ajoute `introAudio: "audio/intro-manche1.mp3"` à chaque manche.

## 5. Le soir J
1. Ouvre le jeu sur le PC (dans Edge) en plein écran (F11), puis clique sur **🔊 Ouvrir le studio**.
2. Vérifie que Spotify est connecté, puis ouvre la télécommande sur ton téléphone.
3. Les potes scannent le QR code. Une fois que tout le monde est là, appuie sur **▶ Lancer la partie** sur la télécommande.
4. Tout se pilote ensuite depuis ton téléphone : Suivant, ✅ Juste / ❌ Faux au buzzer, corriger les réponses écrites, ±100 points, pause musique, sauter à une manche.
   Au clavier du PC : Espace = suivant · J = juste · F = faux · R = relancer · ← précédente · → passer · P = panneau · C = classement.

**Déroulé d'une question** : la question s'affiche en grand avec un compte à rebours 3-2-1, puis la musique part et le chrono démarre. À la télé, on voit en direct qui a répondu (sans dévoiler la réponse).

**Barème (inspiré de Kahoot)** : choix multiple 1000 points maximum, dégressif jusqu'à 500 selon la vitesse ; réponse écrite 1000, où la vitesse compte moitié moins ; buzzer 200 par bonne réponse et −100 pour un mauvais buzz ; estimation 1000 / 750 / 500 / 250 selon le classement, avec un bonus si c'est pile juste. Tout se règle dans Paramètres › Réglages généraux.

**⭐ Points mérite** : sur la télécommande, ⭐ à côté d'un joueur (ou d'une réponse) donne des points bonus pour une idée géniale, avec une animation à la télé. Le type « Question au mérite » est une réponse libre : toutes les idées s'affichent à la télé et tu distribues les étoiles.

**En cas de doute** : sur la télécommande, ⏮ Précédente / 🔄 Relancer / ⏭ Passer. Relancer ou revenir en arrière annule les points déjà donnés pour cette question.

**🧪 Mode test** (bouton en bas de l'accueil ou sur la télécommande) : 3 robots rejoignent la partie et répondent tout seuls, pour répéter tout le jeu sans tes potes. Clique sur « Quitter le mode test » pour les retirer.

**Si un téléphone se déconnecte**, il se reconnecte tout seul et garde ses points. **Si tu recharges la page du PC**, la partie reprend là où elle était avec les scores.

**Conseil** : fais une répétition complète la veille, avec 2 téléphones, pour régler le son et les timecodes.
