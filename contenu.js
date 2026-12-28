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
  "titre": "Le Grand Quiz de Maël",
  "spotifyClientId": "dbc805291b794decbd96da3349a479fe",
  "codeAdmin": "2712",
  "pointsMax": 1000,
  "tempsDefaut": 20,
  "tempsBuzzer": 40,
  "tempsBuzz": 5,
  "dureeExtrait": 20,
  "penaliteBuzz": 100,
  "accueil": "Bonsoir à toutes et à tous, et bienvenue dans le Grand Quiz de Maël ! Installez-vous confortablement, sortez vos téléphones, et que le meilleur gagne.",
  "conclusion": "Et c'est terminé ! Un immense bravo à {gagnant}, notre grand champion de la soirée. Merci à tous d'avoir joué, et joyeux anniversaire Maël !",
  "accueilAudio": "",
  "conclusionAudio": "",
  "jingle": true,
  "jingleAudio": "",
  "musiqueClassement": {
    "artiste": "The Greatest Bits",
    "titre": "Mario Kart 8 Theme",
    "lien": "https://open.spotify.com/track/3DRThoVWxEDR5ka2PxfOxN",
    "debut": "0:00",
    "duree": 20
  },
  "bonus": true,
  "musiqueBonus": {
    "artiste": "Keith & Matthew Strachan",
    "titre": "Let's Play for One Million! (Qui veut gagner des millions)",
    "lien": "https://open.spotify.com/track/7s2grKu5O94hPZIxxa0HMB",
    "debut": "0:00"
  },
  "sonBonus": "audio/coffre-zelda.mp3",
  "gainSonBonus": 0.3,
  "points": {
    "choix": 1000,
    "ecrit": 1000,
    "buzzer": 200,
    "estimation": 1000,
    "merite": 500
  },
  "compteARebours": true,
  "voix": {
    "active": true,
    "nom": "",
    "vitesse": 0.95,
    "hauteur": 0.9,
    "lireQuestions": true,
    "lireStats": true,
    "coupee": true
  },
  "regles": {
    "actif": true,
    "diapos": [
      {
        "emoji": "🎉",
        "titre": "Bienvenue dans {titre} !",
        "texte": "Une soirée, plusieurs jeux, un seul champion.\nVotre téléphone, c'est votre manette : gardez-le allumé !"
      },
      {
        "emoji": "🎮",
        "titre": "Les types de questions",
        "texte": "🔵 Choix multiple : touchez la bonne réponse, le plus vite possible\n✍️ Réponse écrite : tapez l'artiste, le titre ou la réponse\n🔴 Buzzer : le premier qui buzze répond à voix haute\n🔢 Estimation : le plus proche du bon chiffre gagne\n⭐ Question au mérite : la réponse la plus drôle ou la plus créative gagne des étoiles"
      },
      {
        "emoji": "🏆",
        "titre": "Les points",
        "texte": "✅ Bonne réponse : jusqu'à {choix} points, plus vous êtes rapides, plus vous en gagnez\n🔴 Buzzer : {buzzer} points, mais un mauvais buzz coûte {penalite} points\n🔢 Estimation : le plus proche rafle le maximum\n⚡ Questions doublées : points ×2, guettez le badge !"
      },
      {
        "emoji": "🎁",
        "titre": "Et quelques surprises…",
        "texte": "Entre les manches, il pourrait se passer des choses…\nRestez attentifs : rien n'est jamais joué !"
      },
      {
        "emoji": "🚀",
        "titre": "Que le meilleur gagne !",
        "texte": "Première manche d'essai dans un instant…"
      }
    ]
  },
  "musiqueFin": {
    "artiste": "Queen",
    "titre": "We Are the Champions",
    "lien": "https://open.spotify.com/track/0saBeiGcu2dECTvAknHPzL",
    "debut": "0:57"
  }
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
          "debut": "0:43"
        },
        "choix": [
          "In the Navy",
          "Y.M.C.A.",
          "Macho Man",
          "Go West"
        ],
        "reponse": 1,
        "temps": 20
      },
      {
        "mode": "ecrit",
        "question": "✍️ Réponse écrite : quelle est la capitale de la Suisse ?",
        "reponse": "Berne",
        "accepte": [
          "berne",
          "bern"
        ],
        "temps": 20
      },
      {
        "mode": "buzzer",
        "question": "🔴 Buzzer : premier qui reconnaît la chanson !",
        "musique": {
          "artiste": "Batterie Fanfare De La Garde Républicaine",
          "titre": "Hymne National Suisse",
          "debut": "0:00",
          "duree": 40,
          "lien": "https://open.spotify.com/track/7whH257rO9bOry6VD2h1p6"
        },
        "reponse": "Hymne National Suisse",
        "temps": 20
      },
      {
        "mode": "estimation",
        "question": "🔢 Estimation : combien de cantons compte la Suisse ?",
        "unite": "Cantons",
        "reponse": 26,
        "temps": 20
      }
    ]
  },
  {
    "titre": "Blind test – En quelle année ?",
    "sousTitre": "Écoute bien… et trouve l'année de sortie du titre !",
    "theme": "retro",
    "intro": "Première manche : on écoute un tube des années soixante à deux mille dix, et vous devez trouver en quelle année il est sorti.",
    "items": [
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "The Rolling Stones",
          "titre": "(I Can't Get No) Satisfaction",
          "debut": "2:29"
        },
        "choix": [
          "1960",
          "1965",
          "1970",
          "1974"
        ],
        "reponse": 1,
        "temps": 20
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Charles Aznavour",
          "titre": "For Me... Formidable",
          "debut": "0:00",
          "lien": "https://open.spotify.com/track/6LryRmHPjkdq3hRNAdO9KB"
        },
        "choix": [
          "1963",
          "1969",
          "1974",
          "1979"
        ],
        "reponse": 0
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "ABBA",
          "titre": "Dancing Queen",
          "debut": "1:25"
        },
        "choix": [
          "1972",
          "1976",
          "1980",
          "1984"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Claude François",
          "titre": "Alexandrie Alexandra",
          "debut": "0:23"
        },
        "choix": [
          "1971",
          "1974",
          "1978",
          "1982"
        ],
        "reponse": 2
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Michael Jackson",
          "titre": "Billie Jean",
          "debut": "0:00"
        },
        "choix": [
          "1978",
          "1983",
          "1987",
          "1991"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Jean-Jacques Goldman",
          "titre": "Envole-moi",
          "debut": "1:16",
          "lien": "https://open.spotify.com/track/0DVC2pMTkDmkoAW3XyIdYe"
        },
        "choix": [
          "1979",
          "1984",
          "1988",
          "1992"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Téléphone",
          "titre": "Ça (c'est vraiment toi)",
          "debut": "0:00",
          "lien": "https://open.spotify.com/track/7p5Na4GvFzP6M7i1ti2YRJ"
        },
        "choix": [
          "1978",
          "1982",
          "1986",
          "1990"
        ],
        "reponse": 1,
        "double": true
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Pierre Bachelet",
          "titre": "Vingt ans",
          "debut": "0:48",
          "lien": "https://open.spotify.com/track/1kFzGRpOROfp94buXJPvnl"
        },
        "choix": [
          "1980",
          "1983",
          "1987",
          "1991"
        ],
        "reponse": 2,
        "double": false
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Pierre Bachelet",
          "titre": "En l'an 2001",
          "debut": "1:13",
          "lien": "https://open.spotify.com/track/4Lv1Xqqu5vvl3jjiyhGn4j"
        },
        "choix": [
          "1981",
          "1985",
          "1989",
          "1993"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Spice Girls",
          "titre": "Wannabe",
          "debut": "0:04"
        },
        "choix": [
          "1991",
          "1996",
          "2000",
          "2003"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Elvis Crespo",
          "titre": "Suavemente",
          "debut": "0:08",
          "lien": "https://open.spotify.com/track/7JIjUx3GsL0upxmNJacmtz"
        },
        "choix": [
          "1993",
          "1998",
          "2002",
          "2005"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Daft Punk",
          "titre": "One More Time",
          "debut": "0:23"
        },
        "choix": [
          "1996",
          "2000",
          "2004",
          "2007"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Diam's",
          "titre": "La boulette",
          "debut": "0:57"
        },
        "choix": [
          "2002",
          "2006",
          "2009",
          "2012"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "Daft Punk",
          "titre": "Giorgio by Moroder",
          "lien": "https://open.spotify.com/track/0oks4FnzhNp5QPTZtoet7c",
          "debut": "1:40"
        },
        "choix": [
          "2008",
          "2013",
          "2016",
          "2019"
        ],
        "reponse": 1
      },
      {
        "mode": "choix",
        "question": "En quelle année est sorti ce titre ?",
        "musique": {
          "artiste": "GIMS",
          "titre": "Bella",
          "debut": "0:00"
        },
        "choix": [
          "2009",
          "2013",
          "2016",
          "2019"
        ],
        "reponse": 1,
        "double": true
      }
    ]
  },
  {
    "titre": "Émojis",
    "sousTitre": "Quelle chanson se cache derrière ces émojis ?",
    "theme": "manga",
    "intro": "Deuxième manche : les émojis ! Une chanson se cache derrière chaque série de petits dessins… et pour finir, une question au mérite.",
    "items": [
      {
        "mode": "choix",
        "emoji": "🔞💣",
        "question": "Quelle chanson ?",
        "choix": [
          "18's boom",
          "sex bomb",
          "major explosion",
          "18's bomb"
        ],
        "reponse": 1,
        "musiqueReveal": {
          "artiste": "Tom Jones",
          "titre": "Sexbomb",
          "debut": "0:47",
          "lien": "https://open.spotify.com/track/7GHKA8GIMcND6c5nN1sFnD"
        }
      },
      {
        "mode": "choix",
        "emoji": "🐯👁️",
        "question": "Quelle chanson ?",
        "choix": [
          "Eye fo the Tiger",
          "Eye of the Pimus",
          "Eye of the Taiger",
          "Eye of the Tiger"
        ],
        "reponse": 3,
        "musiqueReveal": {
          "artiste": "Survivor",
          "titre": "Eye of the Tiger",
          "debut": "1:19"
        }
      },
      {
        "mode": "choix",
        "emoji": "💩💵",
        "question": "Quelle chanson ?",
        "choix": [
          "Shitty Cash",
          "Shitty money",
          "Etron money",
          "Dirty cash"
        ],
        "reponse": 3,
        "musiqueReveal": {
          "artiste": "PAWSA",
          "titre": "Dirty Cash (Money Talks)",
          "debut": "0:27",
          "lien": "https://open.spotify.com/track/2VyvDGdcVY04cNYou9MFVX"
        }
      },
      {
        "mode": "choix",
        "emoji": "🧊🧊👶",
        "question": "Quelle chanson ?",
        "choix": [
          "Frozen baby",
          "Ice Ice Baby",
          "Cold Cold Young",
          "Iceman"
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
        "emoji": "🏨🇺🇸🌴",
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
          "debut": "1:38"
        }
      },
      {
        "mode": "choix",
        "emoji": "🦁💀🌙",
        "question": "Quelle chanson ?",
        "choix": [
          "Roi lion",
          "Le lion est mort ce soir",
          "Tarzan ",
          "Le lion est morte ce soir"
        ],
        "reponse": 1,
        "musiqueReveal": {
          "artiste": "Henri Salvador",
          "titre": "Le lion est mort ce soir",
          "debut": "0:11",
          "lien": "https://open.spotify.com/track/0hUMKXGkWnvv7VP25otgMM"
        }
      },
      {
        "mode": "choix",
        "emoji": "🛣️🇫🇷🌳",
        "question": "Quelle chanson ?",
        "choix": [
          "Le Sud",
          "Les Champs-Élysées",
          "Douce france",
          "l'autoroute du Sud "
        ],
        "reponse": 1,
        "musiqueReveal": {
          "artiste": "Joe Dassin",
          "titre": "Les Champs-Élysées",
          "debut": "0:24"
        }
      },
      {
        "mode": "choix",
        "emoji": "🪚👩‍🍼🪚",
        "question": "Quelle chanson ?",
        "choix": [
          "scie mâts main si",
          "Si maman si",
          "Si mama si",
          "Scie le gosse"
        ],
        "reponse": 1,
        "musiqueReveal": {
          "artiste": "France Gall",
          "titre": "Si maman si",
          "debut": "0:29",
          "lien": "https://open.spotify.com/track/03iGLcLtCPf7dZJ76LmMH4"
        },
        "temps": 20
      },
      {
        "mode": "merite",
        "emoji": "🍔🥜🧈🥤",
        "question": "Question au mérite : invente le titre du film qui correspond à ces émojis !",
        "double": true,
        "reponse": "",
        "musiqueReveal": {
          "lien": "https://open.spotify.com/track/6KuGgTwvTa7A5WEKubUD4g",
          "artiste": "Les Jones",
          "titre": "Burgers",
          "debut": "0:14"
        }
      }
    ]
  },
  {
    "titre": "Manche mixte partie 1",
    "sousTitre": "Buzzer ou réponse écrite : regarde le symbole à chaque question !",
    "theme": "battle",
    "intro": "Troisième manche, on mélange tout ! Selon la question, vous buzzez ou vous tapez votre réponse : regardez bien le symbole à l'écran. Rap, électro, films et séries… Attention, un mauvais buzz coûte des points.",
    "items": [
      {
        "mode": "ecrit",
        "question": "Rock / punk",
        "musique": {
          "artiste": "The Offspring",
          "titre": "The Kids Aren't Alright",
          "debut": "0:36",
          "duree": 40,
          "lien": "https://open.spotify.com/track/4EchqUKQ3qAQuRNKmeIpnf"
        },
        "reponse": "The Offspring – The Kids Aren't Alright",
        "double": true,
        "accepte": [
          "The Offspring",
          "The Kids Aren't Alright",
          "hc bienne",
          "ehcb"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Pop italienne",
        "musique": {
          "artiste": "The Kolors",
          "titre": "ITALODISCO",
          "debut": "0:33",
          "duree": 40,
          "lien": "https://open.spotify.com/track/3QAU2pj4LUKf7yaTgANlQV"
        },
        "reponse": "The Kolors – ITALODISCO",
        "accepte": [
          "The Kolors",
          "ITALODISCO"
        ]
      },
      {
        "mode": "ecrit",
        "question": "R&B / Hip-hop",
        "musique": {
          "artiste": "DJ Khaled",
          "titre": "Wild Thoughts",
          "debut": "0:00",
          "duree": 40,
          "lien": "https://open.spotify.com/track/1OAh8uOEOvTDqkKFsKksCi"
        },
        "reponse": "DJ Khaled feat. Rihanna & Bryson Tiller – Wild Thoughts",
        "accepte": [
          "DJ Khaled",
          "Wild Thoughts"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Variété française",
        "musique": {
          "artiste": "Michel Sardou",
          "titre": "Les lacs du Connemara",
          "debut": "0:19",
          "duree": 40
        },
        "reponse": "Michel Sardou – Les lacs du Connemara",
        "accepte": [
          "sardou",
          "connemara"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Rap français",
        "musique": {
          "artiste": "Naps",
          "titre": "En détente",
          "debut": "0:10",
          "duree": 40,
          "lien": "https://open.spotify.com/track/5HerMpAegwiAAFOIXNCxED"
        },
        "reponse": "Naps – En détente",
        "accepte": [
          "Naps",
          "En détente"
        ]
      },
      {
        "mode": "buzzer",
        "question": "Rap US",
        "musique": {
          "artiste": "Eminem",
          "titre": "Without Me",
          "debut": "0:04",
          "duree": 40,
          "lien": "https://open.spotify.com/track/7lQ8MOhq6IN2w8EYcFNSUk"
        },
        "reponse": "Eminem – Without Me"
      },
      {
        "mode": "buzzer",
        "question": "Électro",
        "musique": {
          "artiste": "Axwell /\\ Ingrosso",
          "titre": "More Than You Know",
          "debut": "0:42",
          "duree": 40,
          "lien": "https://open.spotify.com/track/6C09ToLEI6k4HOaXBRW49m"
        },
        "reponse": "Axwell /\\ Ingrosso – More Than You Know"
      },
      {
        "mode": "buzzer",
        "question": "Rap français",
        "musique": {
          "artiste": "Népal",
          "titre": "Babylone",
          "debut": "0:25",
          "duree": 40,
          "lien": "https://open.spotify.com/track/5pZJSiwMzuiwP4AIlNbRDZ"
        },
        "reponse": "Népal – Babylone"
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
        "mode": "ecrit",
        "question": "🎬 Films & séries : quelle série ? (500pts bonus titre)",
        "musique": {
          "artiste": "Rodrigo Amarante",
          "titre": "Tuyo (Narcos Theme)",
          "debut": "0:00",
          "duree": 40,
          "lien": "https://open.spotify.com/track/6Dc2tCivms1s2X9myWe4ni"
        },
        "reponse": "Narcos (Rodrigo Amarante – Tuyo)",
        "accepte": [
          "Narcos"
        ]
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
        "mode": "ecrit",
        "question": "🎬 Films & séries : quel film ?",
        "musique": {
          "artiste": "Klaus Badelt",
          "titre": "He's A Pirate",
          "lien": "https://open.spotify.com/track/1lMSFsAPDhbjNOIX4INPvr",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Pirates des Caraïbes (He's a Pirate)",
        "accepte": [
          "Pirates des Caraïbes"
        ]
      },
      {
        "mode": "ecrit",
        "question": "🎬 Films & séries : quelle série ?",
        "musique": {
          "artiste": "Nick Cave & The Bad Seeds",
          "titre": "Red Right Hand",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "Peaky Blinders (Nick Cave – Red Right Hand)",
        "accepte": [
          "Peaky Blinders"
        ]
      },
      {
        "mode": "ecrit",
        "question": "🎬 Films & séries : quel film ?",
        "musique": {
          "artiste": "Raymond Lefèvre",
          "titre": "La Soupe Aux Choux: Générique",
          "lien": "https://open.spotify.com/track/6fZSU4LCrgBQq7QIRDHlg7",
          "debut": "0:00",
          "duree": 40
        },
        "reponse": "La Soupe aux choux (Raymond Lefèvre)",
        "accepte": [
          "Louis de Funès",
          "La Soupe aux choux"
        ]
      },
      {
        "mode": "buzzer",
        "question": "Années 90",
        "musique": {
          "artiste": "Scatman John",
          "titre": "Scatman (ski-ba-bop-ba-dop-bop)",
          "debut": "0:06",
          "duree": 40,
          "lien": "https://open.spotify.com/track/623rRTKwGmgjH6sjE9uWLh"
        },
        "reponse": "Scatman John – Scatman"
      },
      {
        "mode": "buzzer",
        "question": "Électro / dance",
        "musique": {
          "artiste": "Gigi D'Agostino",
          "titre": "L'Amour Toujours",
          "debut": "0:14",
          "duree": 40,
          "lien": "https://open.spotify.com/track/52LJ3hyknOijCrE5gCD0rE"
        },
        "reponse": "Gigi D'Agostino – L'Amour Toujours",
        "double": true
      },
      {
        "mode": "choix",
        "question": "🏟️ À quelle finale de football associe-t-on cette chanson ?",
        "musique": {
          "artiste": "Los Palmeras",
          "titre": "El Bombón",
          "lien": "https://open.spotify.com/track/68drjp77R32xEkzP1vxlF6",
          "debut": "0:25"
        },
        "choix": [
          "Finale de la Copa Sudamericana 2019",
          "Finale de la Copa América 2022",
          "Finale de la Coupe de Colombie 2025",
          "Finale de la Coupe d'Argentine 2026"
        ],
        "reponse": 0
      },
      {
        "mode": "buzzer",
        "question": "???",
        "musique": {
          "artiste": "Daler Mehndi",
          "titre": "Tunak Tunak Tun",
          "lien": "https://open.spotify.com/track/131yybV7A3TmC34a0qE8u8",
          "debut": "0:24",
          "duree": 40
        },
        "reponse": "Daler Mehndi – Tunak Tunak Tun"
      },
      {
        "mode": "buzzer",
        "question": "electro",
        "musique": {
          "artiste": "Enur",
          "titre": "Calabria - 2007 Club Mix",
          "debut": "0:10",
          "duree": 40,
          "lien": "https://open.spotify.com/track/4qZCpiFmplxybUvjGGpcof"
        },
        "reponse": "Enur – Calabria - 2007 Club Mix",
        "double": false
      }
    ],
    "pauseApres": 5
  },
  {
    "titre": "Manche mixte partie 2",
    "sousTitre": "Tape l'artiste OU le titre… et parfois, buzze !",
    "theme": "jungle",
    "intro": "On entre dans la jungle ! Pas de propositions : la plupart du temps vous tapez l'artiste ou le titre, mais certaines questions se jouent au buzzer. Regardez le symbole !",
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
        "mode": "buzzer",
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
          "artiste": "Shouse",
          "titre": "Love Tonight (Edit)",
          "debut": "0:47",
          "lien": "https://open.spotify.com/track/6OufwUcCqo81guU2jAlDVP"
        },
        "reponse": "Shouse – Love Tonight (Edit)",
        "accepte": [
          "Shouse",
          "Love Tonight"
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
        "mode": "buzzer",
        "question": "Artiste ou titre ? (années 70)",
        "musique": {
          "artiste": "Joe Dassin",
          "titre": "L'été indien",
          "debut": "0:49"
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
          "debut": "0:58"
        },
        "reponse": "Johnny Hallyday – Allumer le feu",
        "accepte": [
          "johnny",
          "hallyday",
          "allumer le feu"
        ]
      },
      {
        "mode": "buzzer",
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
          "artiste": "Smily",
          "titre": "Oublier",
          "lien": "https://open.spotify.com/track/3vreOAUcntEQaPmpjxsQVV",
          "debut": "0:59"
        },
        "reponse": "Smily – Oublier",
        "accepte": [
          "smily",
          "oublier"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Maël Zaugg",
          "titre": "Gazzeau",
          "fichier": "audio/gazzeau.mp3",
          "debut": "0:00",
          "duree": 36
        },
        "reponse": "Maël Zaugg – Gazzeau",
        "accepte": [
          "zaugg",
          "gazzeau",
          "gazeau"
        ]
      },
      {
        "mode": "buzzer",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "MAGIC SYSTEM",
          "titre": "1er Gaou",
          "debut": "4:33",
          "lien": "https://open.spotify.com/track/5ohqZJp2b7HRQ6SWmxnXzU"
        },
        "reponse": "MAGIC SYSTEM – 1er Gaou",
        "accepte": [
          "magic system",
          "premier gaou"
        ]
      },
      {
        "mode": "ecrit",
        "question": "Artiste ou titre ?",
        "musique": {
          "artiste": "Djadja & Dinaz",
          "titre": "Vesqui les palabe",
          "fichier": "audio/djadja-dinaz-vesqui.mp3",
          "debut": "0:00",
          "duree": 45
        },
        "reponse": "Djadja & Dinaz – Vesqui les palabe",
        "accepte": [
          "djadja",
          "dinaz",
          "vesqui",
          "palabe"
        ],
        "double": true
      }
    ]
  },
  {
    "titre": "Images mystère",
    "sousTitre": "Pixelisée ou zoomée… l'image se dévoile petit à petit !",
    "theme": "mystere",
    "intro": "Cinquième manche, place au mystère ! Les images se dévoilent petit à petit : choisissez la bonne réponse, et plus vous trouvez tôt, plus vous marquez.",
    "items": [
      {
        "mode": "choix",
        "question": "Qu'est-ce que c'est ?",
        "image": "images/exemple-zoom.svg",
        "effet": "zoom",
        "zoomX": "72%",
        "zoomY": "44%",
        "zoomDepart": 10,
        "temps": 25,
        "choix": [
          "Drapeau suisse",
          "Drapeau danois",
          "Croix-Rouge",
          "Drapeau jurassien"
        ],
        "reponse": 0,
        "double": false
      },
      {
        "mode": "choix",
        "question": "Qu'est-ce que c'est ?",
        "choix": [
          "jessy en mauvaise posture",
          "Jessy complètement rond",
          "Jessy à la forêt",
          "jessy comme un poisson"
        ],
        "reponse": 0,
        "image": "idb:img_b0pohx31",
        "effet": "zoom",
        "pixelDepart": 8,
        "zoomX": "52%",
        "zoomY": "54%",
        "zoomDepart": 10,
        "double": false
      },
      {
        "mode": "choix",
        "question": "Qu'est-ce que c'est ?",
        "choix": [
          "Leonardo di caprio",
          "Leandro di Carpacio",
          "Leonardinho di caprio",
          "Leonardo di Carpacio"
        ],
        "reponse": 3,
        "image": "idb:img_it5a54kt",
        "effet": "zoom",
        "pixelDepart": 8,
        "zoomX": "50%",
        "zoomY": "50%",
        "zoomDepart": 10,
        "double": false
      },
      {
        "mode": "choix",
        "question": "Qu'est-ce que c'est ?",
        "choix": [
          "4 enfants déscolarisés",
          "3 jeunes et un joker",
          "Zaugg, jessy, Ioan, Choparzinho",
          "La réponse D"
        ],
        "reponse": 1,
        "image": "idb:img_8egjr7j5",
        "effet": "zoom",
        "pixelDepart": 17,
        "zoomX": "89%",
        "zoomY": "53%",
        "zoomDepart": 10
      },
      {
        "mode": "choix",
        "question": "Qu'est-ce que c'est ?",
        "choix": [
          "Alain Broquet",
          "Le David Carnal",
          "Trainte",
          "Tristan Neukomm"
        ],
        "reponse": 3,
        "image": "idb:img_isj86rwi",
        "effet": "zoom",
        "pixelDepart": 8,
        "zoomX": "50%",
        "zoomY": "50%",
        "zoomDepart": 10,
        "double": true
      },
      {
        "mode": "choix",
        "question": "Qui as pris la photo?",
        "choix": [
          "Yves",
          "Lucas",
          "Pierr-andré",
          "Giancarlo"
        ],
        "reponse": 3,
        "image": "idb:img_07l62flq",
        "effet": "pixel",
        "pixelDepart": 4,
        "zoomX": "50%",
        "zoomY": "50%",
        "zoomDepart": 6
      },
      {
        "mode": "choix",
        "question": "Qu'est-ce que c'est ?",
        "choix": [
          "Pascal schaer SA",
          "Electro Perin Sàrl",
          "Electro Perrin SA",
          "Electro Perrin Sàrl"
        ],
        "reponse": 3,
        "image": "idb:img_2yru52z3",
        "effet": "pixel",
        "pixelDepart": 3,
        "zoomX": "50%",
        "zoomY": "50%",
        "zoomDepart": 6
      },
      {
        "mode": "choix",
        "question": "De quel oncle s'agit-il (Leo si tu trouve tu gagne 500pts)",
        "choix": [
          "Jérôme",
          "Habs",
          "Philippe ",
          "Jean-Luc"
        ],
        "reponse": 1,
        "image": "idb:img_1cerjq0o",
        "effet": "pixel",
        "pixelDepart": 5,
        "zoomX": "50%",
        "zoomY": "50%",
        "zoomDepart": 6
      },
      {
        "mode": "buzzer",
        "question": "Qui-est-ce?",
        "choix": [
          "Réponse A",
          "Réponse B",
          "Réponse C",
          "Réponse D"
        ],
        "reponse": "Réponse A",
        "image": "idb:img_k8copqkn",
        "effet": "pixel",
        "pixelDepart": 4,
        "zoomX": "50%",
        "zoomY": "50%",
        "zoomDepart": 6,
        "double": true
      }
    ],
    "musiqueFond": {
      "artiste": "Henry Mancini",
      "titre": "The Pink Panther Theme",
      "lien": "https://open.spotify.com/track/0juPSJLFnLFim7BK6VzTes",
      "debut": "0:00"
    }
  },
  {
    "titre": "Quiz – estimation",
    "sousTitre": "Que des estimations : le plus proche gagne !",
    "theme": "nature",
    "intro": "Dernière manche, que des estimations ! Pas besoin de la réponse exacte : le plus proche rafle les points. Voyons qui connaît vraiment le coin, et qui connaît vraiment Maël.",
    "items": [
      {
        "mode": "estimation",
        "question": "Quelle est l'altitude du Chasseral ?",
        "unite": "m",
        "reponse": 1606,
        "temps": 25
      },
      {
        "mode": "estimation",
        "question": "Altitude du Chalet Perrin?",
        "choix": [
          "1974",
          "1979",
          "1220",
          "1991"
        ],
        "reponse": 1220,
        "unite": "m"
      },
      {
        "mode": "estimation",
        "question": "En quelle année a été fondée Electro Perrin ?",
        "choix": [
          "Berne",
          "Jura",
          "Soleure",
          "Neuchâtel"
        ],
        "reponse": 2000
      },
      {
        "mode": "estimation",
        "question": "Quelle est la taille en km du bassin de la birse?",
        "choix": [
          "Moutier",
          "Delémont",
          "Tavannes",
          "Reconvilier"
        ],
        "reponse": 74,
        "unite": "km",
        "double": true
      },
      {
        "mode": "estimation",
        "question": "Quel salaire annuel va toucher tristan en sortant de son diplôme d'avocat?",
        "choix": [
          "Le Rhin",
          "Le Doubs",
          "L'Aar",
          "Le Rhône"
        ],
        "double": false,
        "reponse": 195000,
        "unite": "CHF"
      },
      {
        "mode": "estimation",
        "question": "en quelle année s'est éffondrée la tour de Moron?",
        "choix": [
          "Le Gruyère",
          "La Tête de Moine",
          "Le Vacherin",
          "Le Maréchal"
        ],
        "reponse": 2022
      },
      {
        "mode": "estimation",
        "question": "En quelle année les moines de Bellelay sont-ils mentionnés pour la première fois pour leur fromage ?",
        "unite": "",
        "reponse": 1192,
        "temps": 25
      },
      {
        "mode": "estimation",
        "question": "Depuis quand est diffusé l'animé one piece??",
        "choix": [
          "Les Rangiers",
          "Pierre-Pertuis",
          "Le Weissenstein",
          "La Vue-des-Alpes"
        ],
        "reponse": 1999
      },
      {
        "mode": "estimation",
        "question": "La différence entre l'âge a Elisabeth et Yves réunis et l'âge de Lulu et Maël Réunis",
        "choix": [
          "Réponse A",
          "Réponse B",
          "Réponse C",
          "Réponse D"
        ],
        "reponse": 77,
        "double": true
      }
    ],
    "musiqueFond": {
      "lien": "https://open.spotify.com/track/7zkA4TSmYO1Bko2PnFn0YB",
      "artiste": "L.Dre",
      "titre": "Steven Universe"
    }
  }
];
