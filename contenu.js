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
//   double  : true                          → question doublée (points ×2)
//   choix   : ["A", "B", "C", "D"], reponse: 1   → index de la bonne réponse (0 = la première)
//   reponse : "texte" (écrit / buzzer) ou nombre (estimation), unite: "m"
//   accepte : ["mot1", "mot2"]               → mots validés automatiquement (mode écrit)
//
//  Options d'une manche :
//   theme : "fete" | "retro" | "jazz" | "nature" | "manga" | "mystere" | "battle" | "jungle"
//   intro : texte lu par la voix de l'animateur au début de la manche
//   introAudio : "audio/intro-manche1.mp3"   → ta propre voix enregistrée (remplace la voix de synthèse)
//   multiplicateur : 2                       → points doublés (toute la manche)
//   entrainement : true                      → manche 0 d'entraînement : 0 point, ni classement ni bonus
//   pauseApres : 5                           → pause de 5 minutes après cette manche
// =====================================================================

window.CONFIG = {
  titre: "Le Grand Quiz de Maël",
  spotifyClientId: "dbc805291b794decbd96da3349a479fe",          // ← colle ici le Client ID de ton appli Spotify (voir LISEZMOI)
  codeAdmin: "2712",            // ← code secret du téléphone admin (change-le !)
  // Barème (inspiré de Kahoot) : max par bonne réponse, la vitesse fait descendre jusqu'à la moitié
  // Musique jouée pendant chaque classement entre les manches
  musiqueClassement: { artiste: "The Greatest Bits", titre: "Mario Kart 8 Theme", lien: "https://open.spotify.com/track/3DRThoVWxEDR5ka2PxfOxN", debut: "0:00", duree: 20 },
  // Bonus du dernier : musique pendant le tirage (Les Dents de la mer)
  bonus: true,
  musiqueBonus: { artiste: "John Williams", titre: "Jaws - Main Title", lien: "https://open.spotify.com/track/1iCmwaGmFJHML55zRaqVaC", debut: "0:00" },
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
    "titre": "Entraînement",
    "sousTitre": "Une question de chaque type pour tester… ça ne compte pas !",
    "theme": "fete",
    "entrainement": true,
    "intro": "Petit entraînement pour découvrir les différents types de questions. Ça ne compte pas, profitez-en pour tester !",
    "items": [
      {
        "mode": "choix",
        "question": "🔵 Choix multiple : quel est ce titre ?",
        "musique": {
          "artiste": "Village People",
          "titre": "Y.M.C.A.",
          "debut": "0:00"
        },
        "choix": [
          "In the Navy",
          "Y.M.C.A.",
          "Macho Man",
          "Go West"
        ],
        "reponse": 1
      },
      {
        "mode": "ecrit",
        "question": "✍️ Réponse écrite : quelle est la capitale de la Suisse ?",
        "reponse": "Berne",
        "accepte": [
          "berne",
          "bern"
        ]
      },
      {
        "mode": "buzzer",
        "question": "🔴 Buzzer : premier qui reconnaît la chanson !",
        "musique": {
          "artiste": "Stevie Wonder",
          "titre": "Happy Birthday",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Stevie Wonder – Happy Birthday"
      },
      {
        "mode": "estimation",
        "question": "🔢 Estimation : combien de cantons compte la Suisse ?",
        "unite": "",
        "reponse": 26,
        "temps": 20
      },
      {
        "mode": "merite",
        "question": "⭐ Question au mérite : ton meilleur souhait d'anniversaire pour Maël, en une phrase !"
      }
    ]
  },
  {
    "titre": "Blind test – Des années 60 à 2010",
    "sousTitre": "Choisis la bonne réponse, le plus vite possible !",
    "theme": "retro",
    "intro": "On commence en douceur : un voyage des années soixante jusqu'aux années deux mille dix.",
    "items": [
      {
        "mode": "choix",
        "question": "Quel est ce titre ? (années 60)",
        "musique": {
          "artiste": "The Beatles",
          "titre": "Here Comes The Sun",
          "debut": "0:00"
        },
        "choix": [
          "Let It Be",
          "Here Comes The Sun",
          "Hey Jude",
          "Yesterday"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "Qui joue ce morceau ? (années 60)",
        "musique": {
          "artiste": "The Rolling Stones",
          "titre": "(I Can't Get No) Satisfaction",
          "debut": "0:00"
        },
        "choix": [
          "The Beatles",
          "The Rolling Stones",
          "The Who",
          "The Kinks"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "Quel est ce titre ? (années 70)",
        "musique": {
          "artiste": "Claude François",
          "titre": "Alexandrie Alexandra",
          "debut": "0:00"
        },
        "choix": [
          "Le téléphone pleure",
          "Alexandrie Alexandra",
          "Cette année-là",
          "Magnolias for Ever"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "Qui chante ? (années 70)",
        "musique": {
          "artiste": "ABBA",
          "titre": "Dancing Queen",
          "debut": "0:00"
        },
        "choix": [
          "Boney M.",
          "Bee Gees",
          "ABBA",
          "Village People"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "Quel est ce titre ? (années 80)",
        "musique": {
          "artiste": "Michael Jackson",
          "titre": "Billie Jean",
          "debut": "0:00"
        },
        "choix": [
          "Thriller",
          "Beat It",
          "Bad",
          "Billie Jean",
          "Smooth Criminal",
          "Black or White"
        ],
        "reponse": 3
      },
      {
        "mode": "choix",
        "question": "Quel groupe ? (années 80)",
        "musique": {
          "artiste": "Indochine",
          "titre": "L'aventurier",
          "debut": "0:00"
        },
        "choix": [
          "Téléphone",
          "Noir Désir",
          "Indochine",
          "Les Rita Mitsouko"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "Quel est ce titre ? (années 80)",
        "musique": {
          "artiste": "Bon Jovi",
          "titre": "Livin' On A Prayer",
          "debut": "0:00"
        },
        "choix": [
          "It's My Life",
          "Always",
          "Livin' On A Prayer",
          "Bed of Roses"
        ],
        "reponse": 2,
        "double": true
      },
      {
        "mode": "choix",
        "question": "Quel est ce titre ? (années 90)",
        "musique": {
          "artiste": "Haddaway",
          "titre": "What Is Love",
          "debut": "0:00"
        },
        "choix": [
          "Rhythm Is a Dancer",
          "What Is Love",
          "Mr. Vain",
          "The Rhythm of the Night"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "Qui chante ? (années 90)",
        "musique": {
          "artiste": "Spice Girls",
          "titre": "Wannabe",
          "debut": "0:00"
        },
        "choix": [
          "All Saints",
          "Destiny's Child",
          "Spice Girls",
          "TLC"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "Quel groupe ? (années 90)",
        "musique": {
          "artiste": "Aqua",
          "titre": "Barbie Girl",
          "debut": "0:00"
        },
        "choix": [
          "Vengaboys",
          "Aqua",
          "Eiffel 65",
          "Scooter"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "Qui est-ce ? (années 2000)",
        "musique": {
          "artiste": "Daft Punk",
          "titre": "One More Time",
          "debut": "0:00"
        },
        "choix": [
          "Justice",
          "David Guetta",
          "Daft Punk",
          "Bob Sinclar"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "Quel est ce titre ? (années 2000)",
        "musique": {
          "artiste": "Diam's",
          "titre": "La boulette",
          "debut": "0:00"
        },
        "choix": [
          "DJ",
          "Confessions nocturnes",
          "La boulette",
          "Ma souffrance"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "Quel est ce titre ? (années 2010)",
        "musique": {
          "artiste": "Pharrell Williams",
          "titre": "Happy",
          "debut": "0:00"
        },
        "choix": [
          "Get Lucky",
          "Uptown Funk",
          "Happy",
          "Blurred Lines"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "Quel est ce titre de Daft Punk ? (années 2010)",
        "musique": {
          "artiste": "Daft Punk",
          "titre": "Giorgio by Moroder",
          "lien": "https://open.spotify.com/track/0oks4FnzhNp5QPTZtoet7c",
          "debut": "1:40"
        },
        "choix": [
          "Get Lucky",
          "Instant Crush",
          "Giorgio by Moroder",
          "Lose Yourself to Dance"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "Quel est ce titre ? (années 2010)",
        "musique": {
          "artiste": "GIMS",
          "titre": "Bella",
          "debut": "0:00"
        },
        "choix": [
          "Sapés comme jamais",
          "Bella",
          "J'me tire",
          "Est-ce que tu m'aimes ?"
        ],
        "reponse": 1,
        "double": true
      }
    ]
  },
  {
    "titre": "Émojis",
    "pauseApres": 5,
    "sousTitre": "Quelle chanson se cache derrière ces émojis ?",
    "theme": "manga",
    "intro": "Deuxième manche : les émojis ! Une chanson se cache derrière chaque série de petits dessins.",
    "items": [
      {
        "mode": "choix",
        "emoji": "🟣🌧️",
        "question": "Quelle chanson ?",
        "choix": [
          "Purple Rain",
          "Singin' in the Rain",
          "Umbrella",
          "November Rain"
        ],
        "reponse": 0,
        "musiqueReveal": {
          "artiste": "Prince",
          "titre": "Purple Rain",
          "debut": "0:00"
        }
      },
      {
        "mode": "choix",
        "emoji": "🐯👁️",
        "question": "Quelle chanson ?",
        "choix": [
          "Roar",
          "Eye of the Tiger",
          "The Lion Sleeps Tonight",
          "Hungry Eyes"
        ],
        "reponse": 1,
        "musiqueReveal": {
          "artiste": "Survivor",
          "titre": "Eye of the Tiger",
          "debut": "0:00"
        }
      },
      {
        "mode": "choix",
        "emoji": "🚀👨",
        "question": "Quelle chanson ?",
        "choix": [
          "Space Oddity",
          "Man on the Moon",
          "Rocket Man",
          "Starman"
        ],
        "reponse": 2,
        "musiqueReveal": {
          "artiste": "Elton John",
          "titre": "Rocket Man",
          "debut": "0:00"
        }
      },
      {
        "mode": "choix",
        "emoji": "🧊🧊👶",
        "question": "Quelle chanson ?",
        "choix": [
          "Frozen",
          "Ice Ice Baby",
          "Cold Heart",
          "Baby Shark"
        ],
        "reponse": 1,
        "musiqueReveal": {
          "artiste": "Vanilla Ice",
          "titre": "Ice Ice Baby",
          "debut": "0:00"
        }
      },
      {
        "mode": "choix",
        "emoji": "🎸🏨🌴",
        "question": "Quelle chanson ?",
        "choix": [
          "Highway to Hell",
          "Hotel California",
          "Holiday",
          "Take It Easy"
        ],
        "reponse": 1,
        "double": true,
        "musiqueReveal": {
          "artiste": "Eagles",
          "titre": "Hotel California",
          "debut": "0:00"
        }
      },
      {
        "mode": "choix",
        "emoji": "🦁😴🌙",
        "question": "Quelle chanson ?",
        "choix": [
          "Circle of Life",
          "Roar",
          "The Lion Sleeps Tonight",
          "Hakuna Matata"
        ],
        "reponse": 2,
        "musiqueReveal": {
          "artiste": "The Tokens",
          "titre": "The Lion Sleeps Tonight",
          "debut": "0:00"
        }
      },
      {
        "mode": "choix",
        "emoji": "🛣️🇫🇷🌳",
        "question": "Quelle chanson ?",
        "choix": [
          "La Vie en rose",
          "Les Champs-Élysées",
          "Alors on danse",
          "Je veux"
        ],
        "reponse": 1,
        "musiqueReveal": {
          "artiste": "Joe Dassin",
          "titre": "Les Champs-Élysées",
          "debut": "0:00"
        }
      },
      {
        "mode": "choix",
        "emoji": "👶🔁",
        "question": "Quelle chanson ?",
        "choix": [
          "Oops!... I Did It Again",
          "Baby",
          "...Baby One More Time",
          "Toxic"
        ],
        "reponse": 2,
        "musiqueReveal": {
          "artiste": "Britney Spears",
          "titre": "...Baby One More Time",
          "debut": "0:00"
        }
      },
      {
        "mode": "merite",
        "emoji": "🐔🚀🌕🍟",
        "question": "Question au mérite : invente le titre du film qui correspond à ces émojis !",
        "double": true
      }
    ]
  },
  {
    "titre": "Buzzer – Rap FR, électro, films & tubes",
    "sousTitre": "Le premier qui buzze a 5 secondes pour répondre à voix haute",
    "theme": "battle",
    "intro": "Troisième manche, on accélère : le buzzer ! Rap français, électro et gros tubes. Attention, un mauvais buzz coûte des points.",
    "items": [
      {
        "mode": "buzzer",
        "question": "Rap français",
        "musique": {
          "artiste": "IAM",
          "titre": "Je danse le Mia",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "IAM – Je danse le Mia"
      },
      {
        "mode": "buzzer",
        "question": "Électro",
        "musique": {
          "artiste": "David Guetta",
          "titre": "Titanium",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "David Guetta – Titanium"
      },
      {
        "mode": "buzzer",
        "question": "Rap français",
        "musique": {
          "artiste": "Sexion d'Assaut",
          "titre": "Désolé",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Sexion d'Assaut – Désolé"
      },
      {
        "mode": "buzzer",
        "question": "Électro",
        "musique": {
          "artiste": "Swedish House Mafia",
          "titre": "Don't You Worry Child",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Swedish House Mafia – Don't You Worry Child"
      },
      {
        "mode": "buzzer",
        "question": "Années 60",
        "musique": {
          "artiste": "France Gall",
          "titre": "Poupée de cire, poupée de son",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "France Gall – Poupée de cire, poupée de son"
      },
      {
        "mode": "buzzer",
        "question": "Variété française",
        "musique": {
          "artiste": "Michel Sardou",
          "titre": "Les lacs du Connemara",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Michel Sardou – Les lacs du Connemara"
      },
      {
        "mode": "buzzer",
        "question": "Rap français",
        "musique": {
          "artiste": "Jul",
          "titre": "Tchikita",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Jul – Tchikita"
      },
      {
        "mode": "buzzer",
        "question": "Années 90",
        "musique": {
          "artiste": "Gala",
          "titre": "Freed from Desire",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Gala – Freed from Desire",
        "double": true
      },
      {
        "mode": "buzzer",
        "question": "🎬 Films & séries : quelle série ?",
        "musique": {
          "artiste": "Rodrigo Amarante",
          "titre": "Tuyo (Narcos Theme)",
          "debut": "0:00",
          "duree": 40,
          "lien": "https://open.spotify.com/track/6Dc2tCivms1s2X9myWe4ni"
        },
        "reponse": "Narcos (Rodrigo Amarante – Tuyo)"
      },
      {
        "mode": "buzzer",
        "question": "🎬 Films & séries : quel film ?",
        "musique": {
          "artiste": "Céline Dion",
          "titre": "My Heart Will Go On",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Titanic (Céline Dion – My Heart Will Go On)"
      },
      {
        "mode": "buzzer",
        "question": "🎬 Films & séries : quelle série ?",
        "musique": {
          "artiste": "Manu Pilas",
          "titre": "Bella Ciao",
          "debut": "0:00",
          "duree": 40,
          "lien": "https://open.spotify.com/track/3ISMDCuo2KDOC64nXz0Vah"
        },
        "reponse": "La casa de papel (Bella Ciao)"
      },
      {
        "mode": "buzzer",
        "question": "🎬 Films & séries : quel film ?",
        "musique": {
          "artiste": "Klaus Badelt",
          "titre": "He's A Pirate",
          "lien": "https://open.spotify.com/track/1lMSFsAPDhbjNOIX4INPvr",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Pirates des Caraïbes (He's a Pirate)"
      },
      {
        "mode": "buzzer",
        "question": "🎬 Films & séries : quelle série ?",
        "musique": {
          "artiste": "Nick Cave & The Bad Seeds",
          "titre": "Red Right Hand",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Peaky Blinders (Nick Cave – Red Right Hand)"
      },
      {
        "mode": "buzzer",
        "question": "🎬 Films & séries : quel film ?",
        "musique": {
          "artiste": "Raymond Lefèvre",
          "titre": "La Soupe Aux Choux: Générique",
          "lien": "https://open.spotify.com/track/6fZSU4LCrgBQq7QIRDHlg7",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "La Soupe aux choux (Raymond Lefèvre)"
      },
      {
        "mode": "buzzer",
        "question": "Rap français",
        "musique": {
          "artiste": "PNL",
          "titre": "Au DD",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "PNL – Au DD"
      },
      {
        "mode": "buzzer",
        "question": "Rap français",
        "musique": {
          "artiste": "Naps",
          "titre": "En détente",
          "debut": "0:00",
          "duree": 40,
          "lien": "https://open.spotify.com/track/5HerMpAegwiAAFOIXNCxED"
        },
        "reponse": "Naps – En détente"
      },
      {
        "mode": "buzzer",
        "question": "Pop urbaine",
        "musique": {
          "artiste": "Aya Nakamura",
          "titre": "Djadja",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Aya Nakamura – Djadja"
      },
      {
        "mode": "buzzer",
        "question": "Années 70",
        "musique": {
          "artiste": "Boney M.",
          "titre": "Rasputin",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Boney M. – Rasputin"
      },
      {
        "mode": "buzzer",
        "question": "Électro",
        "musique": {
          "artiste": "Afrojack",
          "titre": "Take Over Control",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Afrojack – Take Over Control"
      },
      {
        "mode": "buzzer",
        "question": "Bonus WTF 🤪",
        "musique": {
          "artiste": "Daler Mehndi",
          "titre": "Tunak Tunak Tun",
          "lien": "https://open.spotify.com/track/131yybV7A3TmC34a0qE8u8",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Daler Mehndi – Tunak Tunak Tun"
      },
      {
        "mode": "buzzer",
        "question": "Rap français",
        "musique": {
          "artiste": "13 Organisé",
          "titre": "Bande organisée",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "13 Organisé – Bande organisée",
        "double": true
      }
    ]
  },
  {
    "titre": "Blind test – Réponse écrite",
    "sousTitre": "Tape l'artiste OU le titre",
    "theme": "jungle",
    "intro": "On entre dans la jungle ! Pas de propositions : vous tapez vous-mêmes l'artiste ou le titre.",
    "items": [
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Stromae",
          "titre": "Alors on danse",
          "debut": "0:00"
        },
        "reponse": "Stromae – Alors on danse",
        "accepte": [
          "stromae",
          "alors on danse"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Orelsan",
          "titre": "Basique",
          "debut": "0:00"
        },
        "reponse": "Orelsan – Basique",
        "accepte": [
          "orelsan",
          "basique"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Indila",
          "titre": "Dernière danse",
          "debut": "0:00"
        },
        "reponse": "Indila – Dernière danse",
        "accepte": [
          "indila",
          "derniere danse"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Eiffel 65",
          "titre": "Blue (Da Ba Dee)",
          "debut": "0:00"
        },
        "reponse": "Eiffel 65 – Blue (Da Ba Dee)",
        "accepte": [
          "eiffel",
          "blue",
          "da ba dee"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Toto",
          "titre": "Africa",
          "debut": "0:00"
        },
        "reponse": "Toto – Africa",
        "accepte": [
          "toto",
          "africa"
        ],
        "double": true
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Bob Sinclar",
          "titre": "Love Generation",
          "debut": "0:00"
        },
        "reponse": "Bob Sinclar – Love Generation",
        "accepte": [
          "sinclar",
          "love generation"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ? (années 70)",
        "musique": {
          "artiste": "Joe Dassin",
          "titre": "L'été indien",
          "debut": "0:00"
        },
        "reponse": "Joe Dassin – L'été indien",
        "accepte": [
          "dassin",
          "ete indien"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Johnny Hallyday",
          "titre": "Allumer le feu",
          "debut": "0:00"
        },
        "reponse": "Johnny Hallyday – Allumer le feu",
        "accepte": [
          "johnny",
          "hallyday",
          "allumer le feu"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Nekfeu",
          "titre": "On verra",
          "debut": "0:00"
        },
        "reponse": "Nekfeu – On verra",
        "accepte": [
          "nekfeu",
          "on verra"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Smiley",
          "titre": "T'oublier",
          "lien": "https://open.spotify.com/track/7IsG5C0o01qkT2mXaHZoUM",
          "debut": "0:00"
        },
        "reponse": "Smiley – T'oublier",
        "accepte": [
          "smiley",
          "oublier"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Magic System",
          "titre": "Premier gaou",
          "debut": "0:00"
        },
        "reponse": "Magic System – Premier gaou",
        "accepte": [
          "magic system",
          "premier gaou"
        ],
        "double": true
      }
    ]
  },
  {
    "titre": "Images mystère",
    "sousTitre": "Pixelisée ou zoomée… l'image se dévoile petit à petit !",
    "theme": "mystere",
    "intro": "Cinquième manche, place au mystère ! Les images se dévoilent petit à petit : plus vous trouvez tôt, plus vous marquez.",
    "items": [
      {
        "mode": "ecrit",
        "question": "Qu'est-ce que c'est ?",
        "image": "images/exemple-pomme.svg",
        "effet": "pixel",
        "pixelDepart": 6,
        "temps": 25,
        "reponse": "Une pomme",
        "accepte": [
          "pomme"
        ]
      },
      {
        "mode": "buzzer",
        "question": "Qu'est-ce que c'est ? Buzzez !",
        "image": "images/exemple-pomme.svg",
        "effet": "pixel",
        "pixelDepart": 5,
        "temps": 30,
        "reponse": "Une pomme"
      },
      {
        "mode": "choix",
        "question": "Qu'est-ce que c'est ?",
        "image": "images/exemple-zoom.svg",
        "effet": "zoom",
        "zoomX": "72%",
        "zoomY": "44%",
        "zoomDepart": 9,
        "temps": 25,
        "choix": [
          "Drapeau suisse",
          "Drapeau danois",
          "Croix-Rouge",
          "Drapeau jurassien"
        ],
        "reponse": 0,
        "double": true
      }
    ]
  },
  {
    "titre": "Quiz – La région et moi",
    "sousTitre": "Questions et estimations",
    "theme": "nature",
    "intro": "Dernière manche ! On part en balade dans la région : voyons qui connaît vraiment le coin, et qui connaît vraiment Maël.",
    "items": [
      {
        "mode": "estimation",
        "question": "Quelle est l'altitude du Chasseral ?",
        "unite": "m",
        "reponse": 1606,
        "temps": 25
      },
      {
        "mode": "choix",
        "question": "En quelle année le canton du Jura est-il entré en souveraineté ?",
        "choix": [
          "1974",
          "1979",
          "1984",
          "1991"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "Depuis le 1er janvier 2026, Moutier fait partie de quel canton ?",
        "choix": [
          "Berne",
          "Jura",
          "Soleure",
          "Neuchâtel"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "Près de quelle localité la Birse prend-elle sa source ?",
        "choix": [
          "Moutier",
          "Delémont",
          "Tavannes",
          "Reconvilier"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "Dans quel cours d'eau la Birse se jette-t-elle ?",
        "choix": [
          "Le Rhin",
          "Le Doubs",
          "L'Aar",
          "Le Rhône"
        ],
        "reponse": 0,
        "double": true
      },
      {
        "mode": "choix",
        "question": "Quel fromage est né à l'abbaye de Bellelay ?",
        "choix": [
          "Le Gruyère",
          "La Tête de Moine",
          "Le Vacherin",
          "Le Maréchal"
        ],
        "reponse": 1
      },
      {
        "mode": "estimation",
        "question": "En quelle année les moines de Bellelay sont-ils mentionnés pour la première fois pour leur fromage ?",
        "unite": "",
        "reponse": 1192,
        "temps": 25
      },
      {
        "mode": "choix",
        "question": "Quel col près de Tavannes était traversé par une route romaine ?",
        "choix": [
          "Les Rangiers",
          "Pierre-Pertuis",
          "Le Weissenstein",
          "La Vue-des-Alpes"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "QUESTION PERSO À COMPLÉTER (ex. sur Maël)",
        "choix": [
          "Réponse A",
          "Réponse B",
          "Réponse C",
          "Réponse D"
        ],
        "reponse": 0
      },
      {
        "mode": "choix",
        "question": "QUESTION PERSO À COMPLÉTER — la dernière, doublée !",
        "choix": [
          "Réponse A",
          "Réponse B",
          "Réponse C",
          "Réponse D"
        ],
        "reponse": 0,
        "double": true
      }
    ]
  }
];
