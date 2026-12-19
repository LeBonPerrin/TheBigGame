// =====================================================================
//  CONTENU DU QUIZ — c'est le seul fichier à modifier
// =====================================================================
//
//  Modes possibles pour une question :
//   "choix"       → 4 ou 6 propositions sur les téléphones (points selon la rapidité)
//   "ecrit"       → les joueurs tapent leur réponse, tu valides sur le téléphone admin
//   "buzzer"      → le premier qui buzze répond à l'oral, tu cliques Juste / Faux
//   "estimation"  → réponse chiffrée, le plus proche gagne (réponse exacte = bonus)
//   "merite"      → réponse libre : tu donnes des ⭐ aux idées les plus drôles / créatives
//
//  Options d'une question :
//   musique : { artiste: "...", titre: "...", debut: "1:05", duree: 20 }
//             debut = timecode où l'extrait démarre, duree = secondes d'extrait
//             si la recherche Spotify trouve la mauvaise version, ajoute
//             lien: "https://open.spotify.com/track/..."  (clic droit > Partager > Copier le lien)
//             sans Spotify : fichier: "audio/mon-extrait.mp3"
//   emoji   : "🐯👁️"                       → affiché en grand sur la télé
//   image   : "images/photo.jpg"            → image affichée sur la télé
//             effet: "pixel", pixelDepart: 8  (pixelisée → nette, 8 = nb de pixels de large au départ)
//             zoom: true, zoomX: "40%", zoomY: "60%", zoomDepart: 8
//             (l'image part zoomée ×8 sur le point X/Y et se dézoome pendant le chrono)
//   temps   : 20                            → secondes pour répondre (sinon tempsDefaut)
//   choix   : ["A", "B", "C", "D"], reponse: 1   → index de la bonne réponse (0 = la première)
//   reponse : "texte" (écrit / buzzer) ou nombre (estimation), unite: "m"
//   accepte : ["mot1", "mot2"]               → mots validés automatiquement (mode écrit)
//
//  Options d'une manche :
//   theme : "fete" | "retro" | "jazz" | "nature" | "manga" | "mystere" | "battle" | "jungle"
//   intro : texte lu par la voix de l'animateur au début de la manche
//   introAudio : "audio/intro-manche1.mp3"   → ta propre voix enregistrée (remplace la voix de synthèse)
//   multiplicateur : 2                       → points doublés (finale)
// =====================================================================

window.CONFIG = {
  titre: "Le Grand Quiz de Maël",
  spotifyClientId: "dbc805291b794decbd96da3349a479fe",          // ← colle ici le Client ID de ton appli Spotify (voir LISEZMOI)
  codeAdmin: "2712",            // ← code secret du téléphone admin (change-le !)
  // Barème (inspiré de Kahoot) : max par bonne réponse, la vitesse fait descendre jusqu'à la moitié
  points: { choix: 1000, ecrit: 1000, buzzer: 200, estimation: 1000, merite: 500 },
  compteARebours: true,         // 3-2-1 avant chaque question
  tempsDefaut: 20,              // secondes par question
  tempsBuzzer: 40,              // durée max d'une question buzzer
  tempsBuzz: 5,                 // secondes pour répondre après un buzz
  dureeExtrait: 20,             // secondes d'extrait par défaut
  penaliteBuzz: 100,            // points retirés pour un mauvais buzz

  // Voix de l'animateur (synthèse vocale du navigateur, ou fichiers audio par manche)
  voix: {
    coupee: true,               // true = pas de voix off (tu animes à l'oral) ; false = voix active
    active: true,
    nom: "",                    // ex. "Henri" ou "Remy" — vide = meilleure voix française trouvée
    vitesse: 0.95,
    hauteur: 0.9,
    lireQuestions: true         // lit à voix haute les questions sans musique
  },
  accueil: "Bonsoir à toutes et à tous, et bienvenue dans le Grand Quiz de Maël ! Installez-vous confortablement, sortez vos téléphones, et que le meilleur gagne.",
  conclusion: "Et c'est terminé ! Un immense bravo à {gagnant}, notre grand champion de la soirée. Merci à tous d'avoir joué, et joyeux anniversaire Maël !"
};

window.MANCHES = [
  {
    titre: "Blind test – Des années 60 à 2010",
    sousTitre: "Choisis la bonne réponse, le plus vite possible !",
    theme: "retro",
    intro: "On commence en douceur ! Un blind test des années soixante jusqu'aux années deux mille dix. Écoutez bien, et choisissez la bonne réponse le plus vite possible : plus vous êtes rapides, plus vous marquez de points.",
    items: [
      { mode: "choix", question: "Quel est ce titre ? (1969)",
        musique: { artiste: "The Beatles", titre: "Here Comes The Sun", debut: "0:00" },
        choix: ["Let It Be", "Here Comes The Sun", "Hey Jude", "Yesterday"], reponse: 1 },
      { mode: "choix", question: "Qui chante ? (années 70)",
        musique: { artiste: "ABBA", titre: "Dancing Queen", debut: "0:00" },
        choix: ["Boney M.", "Bee Gees", "ABBA", "Village People"], reponse: 2 },
      { mode: "choix", question: "Quel est ce titre ? (années 80)",
        musique: { artiste: "Michael Jackson", titre: "Billie Jean", debut: "0:00" },
        choix: ["Thriller", "Beat It", "Bad", "Billie Jean", "Smooth Criminal", "Black or White"], reponse: 3 },
      { mode: "choix", question: "Quel groupe ? (années 90)",
        musique: { artiste: "Nirvana", titre: "Smells Like Teen Spirit", debut: "0:00" },
        choix: ["Pearl Jam", "Nirvana", "Foo Fighters", "Red Hot Chili Peppers"], reponse: 1 },
      { mode: "choix", question: "Qui est-ce ? (années 2000)",
        musique: { artiste: "Daft Punk", titre: "One More Time", debut: "0:00" },
        choix: ["Justice", "David Guetta", "Daft Punk", "Bob Sinclar"], reponse: 2 },
      { mode: "choix", question: "Quel est ce titre ? (années 2010)",
        musique: { artiste: "Pharrell Williams", titre: "Happy", debut: "0:00" },
        choix: ["Get Lucky", "Uptown Funk", "Happy", "Blurred Lines"], reponse: 2 }
    ]
  },
  {
    titre: "Émojis",
    sousTitre: "Quelle chanson se cache derrière ces émojis ?",
    theme: "manga",
    intro: "Deuxième manche : les émojis ! Une chanson se cache derrière chaque série de petits dessins. Et à la fin, une question au mérite : les idées les plus drôles gagnent des étoiles.",
    items: [
      { mode: "choix", emoji: "🟣🌧️", question: "Quelle chanson ?",
        choix: ["Purple Rain", "Singing in the Rain", "Umbrella", "November Rain"], reponse: 0 },
      { mode: "choix", emoji: "🐯👁️", question: "Quelle chanson ?",
        choix: ["Roar", "Eye of the Tiger", "The Lion Sleeps Tonight", "Hungry Eyes"], reponse: 1 },
      { mode: "choix", emoji: "🚀👨", question: "Quelle chanson ?",
        choix: ["Space Oddity", "Man on the Moon", "Rocket Man", "Starman"], reponse: 2 },
      { mode: "merite", emoji: "🐔🚀🌕🍟", question: "Invente le titre du film qui correspond à ces émojis !" }
    ]
  },
  {
    titre: "Buzzer !",
    sousTitre: "Le premier qui buzze a 5 secondes pour répondre à voix haute",
    theme: "battle",
    intro: "Troisième manche, on accélère : le buzzer ! Le premier qui buzze a cinq secondes pour répondre à voix haute. Attention, un mauvais buzz coûte des points.",
    items: [
      { mode: "buzzer", question: "Hip-hop US",
        musique: { artiste: "Dr. Dre", titre: "Still D.R.E.", debut: "0:00", duree: 40 },
        reponse: "Dr. Dre – Still D.R.E." },
      { mode: "buzzer", question: "Rap français",
        musique: { artiste: "IAM", titre: "Je danse le Mia", debut: "0:00", duree: 40 },
        reponse: "IAM – Je danse le Mia" },
      { mode: "buzzer", question: "Jazz",
        musique: { artiste: "The Dave Brubeck Quartet", titre: "Take Five", debut: "0:00", duree: 40 },
        reponse: "Dave Brubeck – Take Five" }
    ]
  },
  {
    titre: "Blind test – Réponse écrite",
    sousTitre: "Tape l'artiste OU le titre",
    theme: "jungle",
    intro: "On entre dans la jungle ! Cette fois, pas de propositions : vous tapez vous-mêmes l'artiste ou le titre. L'animateur sera indulgent sur l'orthographe.",
    items: [
      { mode: "ecrit", question: "Artiste ou titre ?",
        musique: { artiste: "Stromae", titre: "Alors on danse", debut: "0:00" },
        reponse: "Stromae – Alors on danse", accepte: ["stromae", "alors on danse"] },
      { mode: "ecrit", question: "Artiste ou titre ?",
        musique: { artiste: "Queen", titre: "Bohemian Rhapsody", debut: "0:00" },
        reponse: "Queen – Bohemian Rhapsody", accepte: ["queen", "bohemian"] },
      { mode: "ecrit", question: "Artiste ou titre ? (jazz)",
        musique: { artiste: "Louis Armstrong", titre: "What A Wonderful World", debut: "0:00" },
        reponse: "Louis Armstrong – What a Wonderful World", accepte: ["armstrong", "wonderful world"] }
    ]
  },
  {
    titre: "Images mystère",
    sousTitre: "Pixelisée ou zoomée… l'image se dévoile petit à petit !",
    theme: "mystere",
    intro: "Cinquième manche, place au mystère ! Les images commencent toutes pixelisées ou très zoomées, puis se dévoilent petit à petit. Plus vous trouvez tôt, plus vous marquez de points.",
    items: [
      { mode: "ecrit", question: "Qu'est-ce que c'est ?", image: "images/exemple-pomme.svg",
        effet: "pixel", pixelDepart: 6, temps: 25,
        reponse: "Une pomme", accepte: ["pomme"] },
      { mode: "buzzer", question: "Qu'est-ce que c'est ? Buzzez !", image: "images/exemple-pomme.svg",
        effet: "pixel", pixelDepart: 5, temps: 30,
        reponse: "Une pomme" },
      { mode: "choix", question: "Qu'est-ce que c'est ?", image: "images/exemple-zoom.svg",
        effet: "zoom", zoomX: "72%", zoomY: "44%", zoomDepart: 9, temps: 25,
        choix: ["Drapeau suisse", "Drapeau danois", "Croix-Rouge", "Drapeau jurassien"], reponse: 0 }
    ]
  },
  {
    titre: "Quiz – La région et moi",
    sousTitre: "Questions et estimations",
    theme: "nature",
    intro: "Dernière manche ! On pose les écouteurs et on part en balade dans la région. Questions, estimations… voyons qui connaît vraiment le coin, et qui connaît vraiment Maël.",
    items: [
      { mode: "estimation", question: "Quelle est l'altitude du Chasseral ?", unite: "m",
        reponse: 1606, temps: 25 },
      { mode: "choix", question: "En quelle année le canton du Jura est-il entré en souveraineté ?",
        choix: ["1974", "1979", "1984", "1991"], reponse: 1 },
      { mode: "choix", question: "QUESTION PERSO À COMPLÉTER (ex. sur Maël)",
        choix: ["Réponse A", "Réponse B", "Réponse C", "Réponse D"], reponse: 0 }
    ]
  }
];
