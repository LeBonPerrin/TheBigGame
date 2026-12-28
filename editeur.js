'use strict';
/* =====================================================================
   ÉDITEUR DU JEU — écran principal (bouton « ✏️ Paramètres du jeu »)
   Tout est enregistré dans ce navigateur (contenu + voix + images).
   ===================================================================== */

const THEMES_NOMS = { fete: 'Fête 🎉', retro: 'Rétro 📼', jazz: 'Jazz 🎷', nature: 'Nature 🌿', manga: 'Manga ⚡', mystere: 'Mystère 🔍', battle: 'Battle 🔥', jungle: 'Jungle 🌴' };
const MODES_NOMS = { choix: 'Choix multiple', ecrit: 'Réponse écrite', buzzer: 'Buzzer', estimation: 'Estimation (chiffre)', merite: 'Question au mérite ⭐ (réponse libre)' };
const STYLES = [
  ['Pop', 'genre:pop'], ['Rock', 'genre:rock'], ['Rock classique', 'genre:"classic rock"'], ['Hip-hop / Rap US', 'genre:"hip hop"'],
  ['Rap français', 'genre:"rap francais"'], ['R&B', 'genre:"r&b"'], ['Soul / Funk', 'genre:funk'], ['Disco', 'genre:disco'],
  ['Électro / Dance', 'genre:dance'], ['House', 'genre:house'], ['Reggae', 'genre:reggae'], ['Métal', 'genre:metal'],
  ['Punk', 'genre:punk'], ['Jazz', 'genre:jazz'], ['Blues', 'genre:blues'], ['Country', 'genre:country'],
  ['Chanson française', 'genre:chanson'], ['Variété française', 'genre:"variete francaise"'], ['Musiques de films', 'genre:soundtrack'],
  ['Génériques de séries', 'tv theme'], ['Disney / dessins animés', 'disney'], ['Jeux vidéo', 'genre:"video game music"'],
  ['Classique', 'genre:classical'], ['Latino / Reggaeton', 'genre:reggaeton'], ['K-pop', 'genre:k-pop'], ['Indie', 'genre:indie'],
  ['Musique suisse', 'genre:"swiss pop"'], ['Tubes de l\'été', 'summer hits'], ['Années 80 (tout style)', 'year:1980-1989'],
  ['Comédies musicales', 'genre:"show tunes"'], ['Libre (mes mots-clés)', '']
];
const DECENNIES = [['Toutes époques', ''], ['Années 60', 'year:1960-1969'], ['Années 70', 'year:1970-1979'], ['Années 80', 'year:1980-1989'],
  ['Années 90', 'year:1990-1999'], ['Années 2000', 'year:2000-2009'], ['Années 2010', 'year:2010-2019'], ['Années 2020', 'year:2020-2029']];

let ED = null, REC = null, recPath = null;
const SRCH = {};
const GEN = { style: 0, dec: 0, libre: '', mode: 'titre', nbc: 4, n: 6, dep: '30' };
const copie = o => JSON.parse(JSON.stringify(o));
const melanger = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtTemps = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const propre = t => String(t || '').replace(/\s*[-–]\s*(\d{4}\s*)?(remaster|remastered|live|mono|stereo|single|radio edit|version|edit|mix).*$/i, '').replace(/\s*\((feat|with|ft\.|remaster|from)[^)]*\)/ig, '').trim();

/* ---------- chemins dans les données ---------- */
function racine() { return { cfg: ED.cfg, m: ED.manches }; }
function lire(path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), racine()); }
function ecrire(path, v) {
  const ks = path.split('.'), last = ks.pop();
  let o = racine();
  for (const k of ks) { if (o[k] == null) o[k] = {}; o = o[k]; }
  if (v === undefined) delete o[last]; else o[last] = v;
}

/* ---------- sauvegarde ---------- */
let tSave = null;
function sauverEd() {
  clearTimeout(tSave);
  tSave = setTimeout(() => {
    LS.set('quizContenu', { cfg: ED.cfg, manches: ED.manches });
    appliquerContenu(Object.assign({}, ED.cfg, { spotifyClientId: (window.CONFIG || {}).spotifyClientId || ED.cfg.spotifyClientId }), ED.manches);
    VOIX.pick();
    const s = $('#ed-saved'); if (s) { s.textContent = '✔ Enregistré'; setTimeout(() => { if (s) s.textContent = ''; }, 1500); }
  }, 300);
}
async function nettoyerMedias() {
  try {
    const txt = JSON.stringify(ED);
    for (const k of await DB.keys()) if (!txt.includes('idb:' + k)) { await DB.del(k); if (MEDIA[k]) { URL.revokeObjectURL(MEDIA[k]); delete MEDIA[k]; } }
  } catch (e) { }
}
async function stockerMedia(path, blob, prefixe) {
  const k = prefixe + '_' + rid(8);
  await DB.put(k, blob);
  MEDIA[k] = URL.createObjectURL(blob);
  ecrire(path, 'idb:' + k);
  sauverEd();
}

/* ---------- normalisation d'une question selon son mode ---------- */
function normaliserItem(it) {
  if (it.mode === 'choix') {
    if (!Array.isArray(it.choix) || it.choix.length < 2) it.choix = ['Réponse A', 'Réponse B', 'Réponse C', 'Réponse D'];
    if (typeof it.reponse !== 'number' || it.reponse >= it.choix.length) it.reponse = 0;
  } else if (it.mode === 'estimation') {
    if (typeof it.reponse !== 'number') it.reponse = Number(it.reponse) || 0;
  } else if (it.mode === 'merite') {
    if (typeof it.reponse !== 'string') it.reponse = '';
  } else {
    if (typeof it.reponse !== 'string') it.reponse = it.musique ? `${it.musique.artiste} – ${it.musique.titre}` : (Array.isArray(it.choix) ? it.choix[it.reponse] || '' : String(it.reponse ?? ''));
  }
  return it;
}
function typeMedia(it) { return it.musique ? 'musique' : it.image != null ? 'image' : it.emoji != null ? 'emoji' : 'aucun'; }

/* ---------- ouverture / fermeture ---------- */
function ouvrirEditeur() {
  ED = { cfg: copie(Object.assign({}, CFG)), manches: copie(MANCHES), sel: 'cfg' };
  delete ED.cfg.spotifyClientId;
  let el = $('#editeur');
  if (!el) {
    el = document.createElement('div'); el.id = 'editeur'; el.className = 'ed';
    document.body.appendChild(el);
    el.addEventListener('click', clicEd);
    el.addEventListener('input', saisieEd);
    el.addEventListener('change', changeEd);
  }
  rendreEd();
}
async function fermerEditeur() {
  if (REC) REC.stop();
  MUSIC.stop(); VOIX.stop();
  clearTimeout(tSave);
  LS.set('quizContenu', { cfg: ED.cfg, manches: ED.manches });
  appliquerContenu(Object.assign({}, ED.cfg, { spotifyClientId: (window.CONFIG || {}).spotifyClientId }), ED.manches);
  await nettoyerMedias();
  const el = $('#editeur'); if (el) el.remove();
  lastHostKey = ''; renderHote();
  toast('Paramètres enregistrés ✅');
}

/* ---------- rendu ---------- */
function rendreEd() {
  const el = $('#editeur'); if (!el) return;
  const main = $('#edmain'), scroll = main ? main.scrollTop : 0;
  el.innerHTML = `<aside class="ed-side">${htmlCote()}</aside><main class="ed-main" id="edmain">${htmlPanneauEd()}</main>`;
  const m2 = $('#edmain'); if (m2) m2.scrollTop = scroll;
}
function htmlCote() {
  const s = ED.sel;
  return `<h2>✏️ Paramètres du jeu</h2>
    <button class="ed-nav ${s === 'cfg' ? 'on' : ''}" data-e="sel" data-a="cfg">⚙️ Réglages généraux</button>
    <button class="ed-nav ${s === 'voix' ? 'on' : ''}" data-e="sel" data-a="voix">🎙️ Voix de l'animateur</button>
    <button class="ed-nav ${s === 'piques' ? 'on' : ''}" data-e="sel" data-a="piques">💬 Piques entre les manches</button>
    <div class="ed-sec">Manches (ordre de jeu)</div>
    <div class="ed-mi ${s === 'regles' ? 'on' : ''}"><button class="ed-nav" data-e="sel" data-a="regles"><b>0. Règles du jeu</b><small>${(ED.cfg.regles && ED.cfg.regles.actif === false) ? 'désactivée' : ((ED.cfg.regles && ED.cfg.regles.diapos) || REGLES_DEFAUT).length + ' écrans de présentation'}</small></button></div>
    ${ED.manches.map((m, i) => `<div class="ed-mi ${s === i ? 'on' : ''}">
      <button class="ed-nav" data-e="sel" data-a="${i}"><b>${m.entrainement ? '0' : ED.manches.slice(0, i + 1).filter(x => !x.entrainement).length}. ${esc(m.titre || 'Sans titre')}</b><small>${m.items.length} question${m.items.length > 1 ? 's' : ''} · ${esc(THEMES_NOMS[m.theme] || 'Fête 🎉')}${m.multiplicateur > 1 ? ' · ×' + m.multiplicateur : ''}</small></button>
      <span class="ed-ord"><button data-e="mup" data-a="${i}" title="Monter">↑</button><button data-e="mdown" data-a="${i}" title="Descendre">↓</button></span></div>`).join('')}
    <button class="ed-add" data-e="madd">＋ Ajouter une manche</button>
    <div class="ed-sec">Sauvegarde</div>
    <div class="ed-col">
      <button data-e="export">💾 Exporter une sauvegarde</button>
      <label class="ed-btn">📂 Importer une sauvegarde<input type="file" accept=".json,application/json" data-file="import" hidden></label>
      <button data-e="defaut">↺ Revenir au contenu d'origine</button>
    </div>
    <div class="ed-bas"><span id="ed-saved" class="muted small"></span><button class="b-next" data-e="fermer">✔ Terminé</button></div>`;
}
function champ(label, path, type = 'text', extra = '') {
  const v = lire(path);
  if (type === 'textarea') return `<label class="ed-f"><span>${label}</span><textarea data-f="${path}" rows="3" ${extra}>${esc(v ?? '')}</textarea></label>`;
  if (type === 'boolDef') return `<label class="ed-f ed-chk"><input type="checkbox" data-f="${path}" data-t="bool" data-r="1" ${v === false ? '' : 'checked'}><span>${label}</span></label>`;
  if (type === 'bool') return `<label class="ed-f ed-chk"><input type="checkbox" data-f="${path}" data-t="bool" ${v ? 'checked' : ''}><span>${label}</span></label>`;
  return `<label class="ed-f"><span>${label}</span><input type="${type === 'num' ? 'number' : 'text'}" data-f="${path}" ${type === 'num' ? 'data-t="num"' : ''} value="${esc(v ?? '')}" ${extra}></label>`;
}
function htmlVoixRec(path, label) {
  const v = lire(path), on = recPath === path;
  return `<div class="ed-rec ${v ? 'ok' : ''}"><span class="ed-rec-l">🎙️ ${label}${v ? ' <b>· enregistrée</b>' : ''}</span>
    <button class="${on ? 'rec-on' : ''}" data-e="rec" data-a="${path}">${on ? '⏹ Arrêter' : (v ? '⏺ Réenregistrer' : '⏺ Enregistrer')}</button>
    ${v ? `<button data-e="recplay" data-a="${path}">▶ Écouter</button><button data-e="recdel" data-a="${path}">🗑</button>` : ''}
    <label class="ed-btn">📁 Fichier<input type="file" accept="audio/*" data-file="audio" data-a="${path}" hidden></label></div>`;
}
function htmlPanneauEd() {
  const s = ED.sel;
  if (s === 'cfg') return `<h1>⚙️ Réglages généraux</h1>
    <div class="ed-grid">
      ${champ('Titre du jeu', 'cfg.titre')}
      ${champ('Code de la télécommande', 'cfg.codeAdmin')}
      ${champ('Temps par question (secondes)', 'cfg.tempsDefaut', 'num')}
      ${champ('Durée des extraits musicaux (secondes)', 'cfg.dureeExtrait', 'num')}
      ${champ('Durée max d\'une question buzzer (secondes)', 'cfg.tempsBuzzer', 'num')}
      ${champ('Temps pour répondre après un buzz (secondes)', 'cfg.tempsBuzz', 'num')}
      ${champ('Points retirés pour un mauvais buzz', 'cfg.penaliteBuzz', 'num')}
      ${champ('Compte à rebours 3-2-1 avant chaque question', 'cfg.compteARebours', 'bool')}
    </div>
    <h2>🎵 Musique du classement</h2>
    <p class="muted small">Jouée à chaque classement entre les manches (laisser vide = pas de musique).</p>
    <div class="ed-grid">
      ${champ('Artiste', 'cfg.musiqueClassement.artiste')}
      ${champ('Titre', 'cfg.musiqueClassement.titre')}
      ${champ('Lien Spotify (facultatif, version exacte)', 'cfg.musiqueClassement.lien')}
      ${champ('Départ (min:s)', 'cfg.musiqueClassement.debut')}
      ${champ('Durée (secondes)', 'cfg.musiqueClassement.duree', 'num')}
    </div>
    <button class="ed-play" data-e="ecoutemc">▶ Écouter</button> <button data-e="stop">⏹</button>
    <h2>🏆 Musique du podium final</h2>
    <p class="muted small">Jouée sur le podium à la fin de la partie (laisser vide = pas de musique).</p>
    <div class="ed-grid">
      ${champ('Artiste', 'cfg.musiqueFin.artiste')}
      ${champ('Titre', 'cfg.musiqueFin.titre')}
      ${champ('Lien ou ID Spotify', 'cfg.musiqueFin.lien')}
      ${champ('Départ (min:s)', 'cfg.musiqueFin.debut')}
    </div>
    <button class="ed-play" data-e="ecoutemf">▶ Écouter</button> <button data-e="stop">⏹</button>
    <h2>🎰 Bonus du dernier</h2>
    <p class="muted small">Après chaque classement (sauf le dernier), le dernier lance une machine à sous et gagne un bonus : carapace, éclair, fusée, champignon, aimant ou poulpe.</p>
    <div class="ed-grid">${champ('Activer le bonus du dernier', 'cfg.bonus', 'boolDef')}</div>
    <div class="ed-grid">
      ${champ('Musique du tirage — artiste', 'cfg.musiqueBonus.artiste')}
      ${champ('Musique du tirage — titre', 'cfg.musiqueBonus.titre')}
      ${champ('Lien Spotify (facultatif)', 'cfg.musiqueBonus.lien')}
      ${champ('Départ (min:s)', 'cfg.musiqueBonus.debut')}
    </div>
    <button class="ed-play" data-e="ecoutemb">▶ Écouter la musique du tirage</button> <button data-e="stop">⏹</button>
    ${htmlVoixRec('cfg.sonBonus', 'Son quand le bonus apparaît (fichier audio, sinon fanfare intégrée)')}
    ${ED.cfg.sonBonus ? `<div class="ed-gain"><label class="ed-f"><span>Volume du son importé : <b id="gainval">${Math.round((Number(ED.cfg.gainSonBonus) || 1) * 100)} %</b></span><input type="range" min="0.1" max="4" step="0.1" data-f="cfg.gainSonBonus" data-t="num" value="${Number(ED.cfg.gainSonBonus) || 1}"></label><button class="ed-play" data-e="testson">▶ Tester le son</button></div>` : ''}
    <h2>🏆 Barème des points</h2>
    <div class="ed-grid">
      ${champ('Choix multiple (max, selon la vitesse)', 'cfg.points.choix', 'num')}
      ${champ('Réponse écrite (max, selon la vitesse)', 'cfg.points.ecrit', 'num')}
      ${champ('Buzzer (bonne réponse)', 'cfg.points.buzzer', 'num')}
      ${champ('Estimation (le plus proche)', 'cfg.points.estimation', 'num')}
      ${champ('Point mérite ⭐ (par étoile)', 'cfg.points.merite', 'num')}
    </div>
    <div class="ed-info">Barème inspiré de Kahoot : une bonne réponse immédiate vaut le maximum, et la valeur descend jusqu'à la moitié à la fin du chrono (formule officielle : (1 − temps ÷ chrono ÷ 2) × points). En réponse écrite, la vitesse compte moitié moins (il faut taper). Buzzer : peu de points, mais beaucoup de questions qui s'enchaînent. Estimation : 100 % au plus proche, puis 75 %, 50 %, 25 %, et bonus de 50 % si c'est pile juste. Mérite : tu donnes des ⭐ quand tu veux, depuis la télécommande.</div>`;
  if (s === 'voix') {
    const voix = VOIX.liste();
    return `<h1>🎙️ Voix de l'animateur</h1>
      <div class="ed-info">Enregistre ta propre voix avec le bouton ⏺ (ton navigateur va demander l'accès au micro), ou importe un fichier audio. <b>Un enregistrement remplace toujours la voix de synthèse.</b> Tu peux aussi enregistrer chaque intro de manche et chaque question dans leurs pages.</div>
      <div class="ed-coupe">${champ('🔇 Couper complètement la voix off (j\'anime moi-même à l\'oral)', 'cfg.voix.coupee', 'bool')}<p class="muted small">Coupe la voix de synthèse et tes enregistrements. Les jingles et les bruitages restent actifs.</p></div>
      <h3>Accueil (au lancement de la partie)</h3>
      ${champ('Texte (lu par la voix de synthèse s\'il n\'y a pas d\'enregistrement)', 'cfg.accueil', 'textarea')}
      ${htmlVoixRec('cfg.accueilAudio', 'Ma voix pour l\'accueil')}
      <h3>Conclusion (au podium)</h3>
      ${champ('Texte — {gagnant} sera remplacé par le nom du vainqueur', 'cfg.conclusion', 'textarea')}
      ${htmlVoixRec('cfg.conclusionAudio', 'Ma voix pour la conclusion')}
      <h3>🎵 Jingle de début de manche</h3>
      <div class="ed-grid">${champ('Jouer le jingle intégré au début de chaque manche', 'cfg.jingle', 'bool')}</div>
      <button data-e="testjingle">▶ Écouter le jingle intégré</button>
      ${htmlVoixRec('cfg.jingleAudio', 'Mon propre jingle (remplace le jingle intégré)')}
      <p class="muted small">Tu peux enregistrer un jingle à la voix ou importer un MP3. Chaque manche peut aussi avoir son jingle spécial (dans la page de la manche).</p>
      <h3>Voix de synthèse (quand il n'y a pas d'enregistrement)</h3>
      <div class="ed-grid">
        ${champ('Activer la voix de synthèse', 'cfg.voix.active', 'bool')}
        ${champ('Lire à voix haute les questions sans musique', 'cfg.voix.lireQuestions', 'bool')}
        ${champ('Annoncer un trophée marrant au classement', 'cfg.voix.lireStats', 'bool')}
        <label class="ed-f"><span>Voix utilisée</span><select data-f="cfg.voix.nom"><option value="">Automatique (meilleure trouvée)</option>${voix.map(n => `<option ${ED.cfg.voix.nom === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="ed-f"><span>Vitesse</span><input type="range" min="0.6" max="1.4" step="0.05" data-f="cfg.voix.vitesse" data-t="num" value="${ED.cfg.voix.vitesse}"></label>
        <label class="ed-f"><span>Hauteur (grave ↔ aigu)</span><input type="range" min="0.5" max="1.5" step="0.05" data-f="cfg.voix.hauteur" data-t="num" value="${ED.cfg.voix.hauteur}"></label>
      </div>
      <button data-e="testvoix">🔊 Tester la voix de synthèse</button>
      <p class="muted">${voix.length} voix françaises sur ce PC. Astuce : Microsoft Edge propose des voix « Natural » plus naturelles.</p>`;
  }
  if (s === 'regles') {
    if (!ED.cfg.regles) ED.cfg.regles = { actif: true, diapos: copie(REGLES_DEFAUT) };
    if (!Array.isArray(ED.cfg.regles.diapos)) ED.cfg.regles.diapos = copie(REGLES_DEFAUT);
    const D = ED.cfg.regles.diapos;
    return `<h1>📖 Manche 0 – Règles du jeu</h1>
      <div class="ed-info">Des écrans de présentation affichés à la télé juste après « Lancer la partie », avant la manche 1. Tu passes de l'un à l'autre avec la télécommande. Dans les textes, <code>{choix}</code>, <code>{buzzer}</code>, <code>{penalite}</code>, <code>{merite}</code> et <code>{titre}</code> sont remplacés par tes réglages. Une ligne par point.</div>
      <div class="ed-grid">${champ('Afficher la manche 0 (règles)', 'cfg.regles.actif', 'boolDef')}</div>
      ${D.map((d, k) => `<div class="ed-q">
        <div class="ed-qh"><b>Écran ${k + 1}</b><span class="ed-qa"><button data-e="rup" data-a="${k}">↑</button><button data-e="rdown" data-a="${k}">↓</button><button data-e="rdel" data-a="${k}">🗑</button></span></div>
        <div class="ed-grid">${champ('Émoji', `cfg.regles.diapos.${k}.emoji`)}${champ('Titre', `cfg.regles.diapos.${k}.titre`)}</div>
        ${champ('Texte (une ligne par point)', `cfg.regles.diapos.${k}.texte`, 'textarea', 'rows="5"')}
      </div>`).join('')}
      <button class="ed-add" data-e="radd">＋ Ajouter un écran</button> <button data-e="rdefaut">↺ Textes d'origine</button>`;
  }
  if (s === 'piques') return `<h1>💬 Piques entre les manches</h1>
    <div class="ed-info">Après chaque manche, 3 trophées tirés au sort s'affichent sous le classement (4 au podium final). Pour chaque trophée, une phrase est choisie au hasard dans ta liste. <b>Une phrase par ligne.</b> Les mots entre accolades sont remplacés automatiquement.</div>
    ${TROPHEES_INFO.map(([k, em, titre, quand, vars]) => {
      const perso = ED.cfg.piques && Array.isArray(ED.cfg.piques[k]) && ED.cfg.piques[k].length;
      const actif = !(ED.cfg.trophees && ED.cfg.trophees[k] === false);
      return `<div class="ed-q ${actif ? '' : 'ed-off'}">
        <div class="ed-qh"><span class="ed-tr-e">${em}</span><b>${esc(titre)}</b><span class="muted small">— ${esc(quand)}</span>
          <span class="ed-qa">${champ('Actif', `cfg.trophees.${k}`, 'boolDef')}</span></div>
        <div class="muted small">Variables : ${esc(vars)}</div>
        <textarea data-f="cfg.piques.${k}" data-t="lignes" rows="${Math.max(3, (perso ? ED.cfg.piques[k] : PIQUES[k]).length + 1)}">${esc((perso ? ED.cfg.piques[k] : PIQUES[k]).join('\n'))}</textarea>
        <div class="adm-row"><button data-e="apercu" data-a="${k}">🎲 Aperçu</button>${perso ? `<button data-e="piquedef" data-a="${k}">↺ Phrases d'origine</button>` : '<span class="muted small">Phrases d\'origine</span>'}</div>
      </div>`;
    }).join('')}`;
  const i = s, m = ED.manches[i]; if (!m) return '';
  return `<div class="ed-titre"><h1>${m.entrainement ? 'Manche 0 – Entraînement' : 'Manche ' + ED.manches.slice(0, i + 1).filter(x => !x.entrainement).length}</h1><button class="ed-danger" data-e="mdel" data-a="${i}">🗑 Supprimer la manche</button></div>
    <div class="ed-grid">
      ${champ('Titre', `m.${i}.titre`)}
      ${champ('Sous-titre', `m.${i}.sousTitre`)}
      <label class="ed-f"><span>Thème visuel</span><select data-f="m.${i}.theme" data-r="1">${Object.entries(THEMES_NOMS).map(([k, n]) => `<option value="${k}" ${(m.theme || 'fete') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${champ('Manche d\'entraînement (0 point, sans classement ni bonus)', `m.${i}.entrainement`, 'bool')}
      <label class="ed-f"><span>Pause après cette manche (minutes, vide = aucune)</span><input type="number" min="0" max="30" data-f="m.${i}.pauseApres" data-t="num" value="${esc(m.pauseApres || '')}" placeholder="aucune"></label>
      <label class="ed-f"><span>Points</span><select data-f="m.${i}.multiplicateur" data-t="num" data-r="1">${[1, 2, 3].map(x => `<option value="${x}" ${(m.multiplicateur || 1) === x ? 'selected' : ''}>${x === 1 ? 'Normaux' : '×' + x}</option>`).join('')}</select></label>
    </div>
    <details class="ed-mr" ${m.musiqueFond && (m.musiqueFond.artiste || m.musiqueFond.lien) ? 'open' : ''}><summary>🎶 Musique d'ambiance pendant les questions sans musique (ex. images, quiz)</summary>
      <div class="ed-grid">${champ('Artiste', `m.${i}.musiqueFond.artiste`)}${champ('Titre', `m.${i}.musiqueFond.titre`)}${champ('Lien ou ID Spotify', `m.${i}.musiqueFond.lien`)}${champ('Départ (min:s)', `m.${i}.musiqueFond.debut`)}</div>
      <p class="muted small">Elle joue pendant le chrono et reprend là où elle s'était arrêtée à la question suivante.</p></details>
    ${champ('Intro lue au début de la manche', `m.${i}.intro`, 'textarea')}
    ${htmlVoixRec(`m.${i}.introAudio`, 'Ma voix pour l\'intro')}
    ${htmlVoixRec(`m.${i}.jingleAudio`, 'Jingle spécial pour cette manche (facultatif)')}
    ${htmlGenerateur(i)}
    <h2>Questions (${m.items.length})</h2>
    ${m.items.map((it, k) => htmlQuestion(i, k, normaliserItem(it))).join('')}
    <button class="ed-add" data-e="qadd" data-a="${i}">＋ Ajouter une question</button>`;
}
function htmlGenerateur(i) {
  return `<details class="ed-gen" ${GEN.ouvert ? 'open' : ''} data-gen-details>
    <summary>🪄 Générateur automatique de blind test (Spotify)</summary>
    <div class="ed-grid">
      <label class="ed-f"><span>Style</span><select data-g="style">${STYLES.map(([n], j) => `<option value="${j}" ${GEN.style == j ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="ed-f"><span>Époque</span><select data-g="dec">${DECENNIES.map(([n], j) => `<option value="${j}" ${GEN.dec == j ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="ed-f"><span>Mots-clés en plus (facultatif)</span><input data-g="libre" value="${esc(GEN.libre)}" placeholder="ex. Johnny, bande originale…"></label>
      <label class="ed-f"><span>Type de question</span><select data-g="mode">
        <option value="titre" ${GEN.mode === 'titre' ? 'selected' : ''}>Choix : trouver le titre</option>
        <option value="artiste" ${GEN.mode === 'artiste' ? 'selected' : ''}>Choix : trouver l'artiste</option>
        <option value="ecrit" ${GEN.mode === 'ecrit' ? 'selected' : ''}>Réponse écrite</option>
        <option value="buzzer" ${GEN.mode === 'buzzer' ? 'selected' : ''}>Buzzer</option></select></label>
      <label class="ed-f"><span>Propositions (choix)</span><select data-g="nbc"><option ${GEN.nbc == 4 ? 'selected' : ''}>4</option><option ${GEN.nbc == 6 ? 'selected' : ''}>6</option></select></label>
      <label class="ed-f"><span>Nombre de questions</span><input type="number" min="1" max="20" data-g="n" value="${GEN.n}"></label>
      <label class="ed-f"><span>Départ des extraits</span><select data-g="dep">
        ${[['0', 'Au tout début'], ['30', 'À 0:30'], ['45', 'À 0:45'], ['60', 'À 1:00'], ['alea', 'Aléatoire']].map(([v, n]) => `<option value="${v}" ${GEN.dep === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </div>
    <button class="b-gen" data-e="gen" data-a="${i}">🪄 Générer et ajouter à cette manche</button>
    <p class="muted small">Les morceaux sont choisis au hasard parmi les résultats Spotify : écoute-les et remplace ceux qui ne te plaisent pas (🔎 dans chaque question).</p>
  </details>`;
}
function htmlQuestion(i, k, it) {
  const p = `m.${i}.items.${k}`, tm = typeMedia(it);
  let media = '';
  if (tm === 'musique') {
    const mu = it.musique;
    media = `<div class="ed-musique">
      <div class="ed-grid">${champ('Artiste', `${p}.musique.artiste`)}${champ('Titre', `${p}.musique.titre`)}</div>
      <div class="ed-srch"><input data-srch="${p}" placeholder="🔎 Chercher un morceau sur Spotify…" value="${esc(SRCH[p] ? SRCH[p].q : '')}"><button data-e="srch" data-a="${p}">Chercher</button></div>
      <div class="ed-res">${SRCH[p] && SRCH[p].res ? SRCH[p].res.map((t, j) => `<div class="ed-r"><span><b>${esc(t.artiste)}</b> – ${esc(t.titre)} <span class="muted small">${esc(t.album || '')}</span></span><button data-e="pick" data-a="${p}" data-b="${j}">Utiliser</button></div>`).join('') || '<div class="muted">Aucun résultat</div>' : ''}</div>
      <div class="ed-lien ed-fich">${champ('Ou fichier audio à la place de Spotify (chemin, ex. audio/gazzeau.mp3)', `${p}.musique.fichier`, 'text', 'placeholder="vide = Spotify"')}<label class="ed-btn">📁 Importer un fichier<input type="file" accept="audio/*" data-file="musfile" data-a="${p}" hidden></label>${mu.fichier ? `<button class="ed-mini" data-e="unfich" data-a="${p}" title="Retirer le fichier">✕</button>` : ''}</div>
      <div class="ed-lien">${champ('Lien ou ID Spotify (colle le lien « Partager › Copier le lien » ou le track ID)', `${p}.musique.lien`, 'text', 'placeholder="https://open.spotify.com/track/… ou 4EchqUKQ3qAQuRNKmeIpnf"')}${mu.lien ? `<button class="ed-mini" data-e="unlien" data-a="${p}" title="Retirer le lien">✕</button>` : ''}</div>
      <div class="ed-tc">
        <label class="ed-f"><span>Départ de l'extrait (min:s)</span><input data-f="${p}.musique.debut" value="${esc(mu.debut || '0:00')}" class="tc"></label>
        <button data-e="tcm" data-a="${p}">−5 s</button><button data-e="tcp" data-a="${p}">+5 s</button>
        <button class="ed-play" data-e="ecoute" data-a="${p}">▶ Écouter depuis le départ</button>
        <button data-e="marque" data-a="${p}">📍 Départ = maintenant</button><button data-e="stop">⏹</button>
        <label class="ed-f ed-court"><span>Durée (s)</span><input type="number" data-f="${p}.musique.duree" data-t="num" value="${esc(mu.duree || '')}" placeholder="${ED.cfg.dureeExtrait}"></label>
      </div></div>`;
  } else if (tm === 'emoji') media = champ('Émojis affichés en grand', `${p}.emoji`) + htmlPaletteEmoji(p);
  else if (tm === 'image') {
    const url = mediaUrl(it.image);
    media = `<div class="ed-img">
      <div class="ed-imgbox" data-e="zoompt" data-a="${p}">${url ? `<img src="${esc(url)}" alt="" class="${(it.effet || (it.zoom ? 'zoom' : 'aucun')) === 'pixel' ? 'ed-pix' : ''}">${(it.effet || (it.zoom ? 'zoom' : 'aucun')) === 'zoom' ? `<span class="ed-pt" style="left:${esc(it.zoomX || '50%')};top:${esc(it.zoomY || '50%')}"></span>` : ''}` : '<span class="muted">Pas encore d\'image</span>'}</div>
      <div class="ed-col">
        <label class="ed-btn">🖼️ Choisir une image<input type="file" accept="image/*" data-file="image" data-a="${p}" hidden></label>
        <label class="ed-f"><span>Effet</span><select data-f="${p}.effet" data-r="1">${[['pixel', '🟪 Pixelisé → net'], ['zoom', '🔍 Zoomé → dézoom'], ['aucun', 'Image normale']].map(([v, n]) => `<option value="${v}" ${(it.effet || (it.zoom ? 'zoom' : 'aucun')) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        ${(it.effet || (it.zoom ? 'zoom' : 'aucun')) === 'zoom' ? `<label class="ed-f"><span>Zoom de départ : ×${it.zoomDepart || 6}</span><input type="range" min="2" max="20" step="1" data-f="${p}.zoomDepart" data-t="num" data-r="1" value="${it.zoomDepart || 6}"></label>
        <p class="muted small">Clique sur l'image pour choisir le point de départ du zoom.</p>` : ''}
        ${(it.effet || (it.zoom ? 'zoom' : 'aucun')) === 'pixel' ? `<label class="ed-f"><span>Pixelisation de départ : ${it.pixelDepart || 8} pixels de large (plus petit = plus dur)</span><input type="range" min="3" max="40" step="1" data-f="${p}.pixelDepart" data-t="num" data-r="1" value="${it.pixelDepart || 8}"></label>
        <p class="muted small">L'image devient nette petit à petit pendant le chrono. Combine avec le type « Buzzer » (réponse à voix haute) ou « Réponse écrite ».</p>` : ''}
      </div></div>`;
  }
  if (tm !== 'musique') {
    const mr = it.musiqueReveal || {};
    const km = p + '#mr';
    media += `<details class="ed-mr" ${mr.artiste || mr.lien || tm === 'emoji' ? 'open' : ''}><summary>🎵 Musique jouée à la révélation de la réponse${tm === 'emoji' ? '' : ' (facultatif)'}</summary>
      ${tm === 'emoji' ? '<p class="muted small">Pendant la question, pas de musique (sinon la chanson donnerait la réponse) : elle démarre quand la réponse s\'affiche et continue jusqu\'à la question suivante.</p>' : ''}
      <div class="ed-srch"><input data-srch="${km}" placeholder="🔎 Chercher le morceau sur Spotify…" value="${esc(SRCH[km] ? SRCH[km].q : '')}"><button data-e="srchmr" data-a="${p}">Chercher</button></div>
      <div class="ed-res">${SRCH[km] && SRCH[km].res ? SRCH[km].res.map((t, j) => `<div class="ed-r"><span><b>${esc(t.artiste)}</b> – ${esc(t.titre)} <span class="muted small">${esc(t.album || '')}</span></span><button data-e="pickmr" data-a="${p}" data-b="${j}">Utiliser</button></div>`).join('') || '<div class="muted">Aucun résultat</div>' : ''}</div>
      <div class="ed-grid">${champ('Artiste', `${p}.musiqueReveal.artiste`)}${champ('Titre', `${p}.musiqueReveal.titre`)}${champ('Lien ou ID Spotify', `${p}.musiqueReveal.lien`)}${champ('Départ (min:s)', `${p}.musiqueReveal.debut`)}</div>
      <button class="ed-play" data-e="ecoutemr" data-a="${p}">▶ Écouter</button> <button data-e="stop">⏹</button></details>`;
  }
  let rep = '';
  if (it.mode === 'choix') rep = `<div class="ed-choix">${it.choix.map((c, j) => `<div class="ed-ch c${j}"><input type="radio" name="bonne-${i}-${k}" data-e="bonne" data-a="${p}" data-b="${j}" ${it.reponse === j ? 'checked' : ''} title="Bonne réponse"><span class="sh">${SHAPES[j]}</span><input data-f="${p}.choix.${j}" value="${esc(c)}">${it.choix.length > 2 ? `<button class="ed-mini" data-e="chdel" data-a="${p}" data-b="${j}">✕</button>` : ''}</div>`).join('')}
    ${it.choix.length < 6 ? `<button class="ed-mini" data-e="chadd" data-a="${p}">＋ proposition</button>` : ''}<span class="muted small">● = bonne réponse</span></div>`;
  else if (it.mode === 'estimation') rep = `<div class="ed-grid">${champ('Bonne réponse (nombre)', `${p}.reponse`, 'num')}${champ('Unité', `${p}.unite`)}</div>`;
  else if (it.mode === 'ecrit') rep = `<div class="ed-grid">${champ('Réponse affichée', `${p}.reponse`)}<label class="ed-f"><span>Mots acceptés automatiquement (séparés par des virgules)</span><input data-f="${p}.accepte" data-t="liste" value="${esc((it.accepte || []).join(', '))}"></label></div>`;
  else if (it.mode === 'merite') rep = `<div class="ed-info">Pas de bonne réponse : les joueurs écrivent ce qu'ils veulent, toutes les idées s'affichent à la télé, et tu donnes des ⭐ aux meilleures depuis la télécommande.</div>${champ('Note pour toi (facultatif)', `${p}.reponse`)}`;
  else rep = champ('Réponse attendue (pour toi)', `${p}.reponse`);
  return `<div class="ed-q ${it.double ? 'ed-q-double' : ''}">
    <div class="ed-qh"><b>Q${k + 1}</b>
      <select data-f="${p}.mode" data-r="1">${Object.entries(MODES_NOMS).map(([v, n]) => `<option value="${v}" ${it.mode === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <label class="ed-x2" title="Question doublée : points ×2"><input type="checkbox" data-f="${p}.double" data-t="bool" data-r="1" ${it.double ? 'checked' : ''}> ⚡ ×2</label>
      <select data-e-media="${p}">${[['aucun', 'Sans média'], ['musique', '🎵 Musique'], ['emoji', '😀 Émojis'], ['image', '🖼️ Image']].map(([v, n]) => `<option value="${v}" ${tm === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <span class="ed-qa"><button data-e="qup" data-a="${p}">↑</button><button data-e="qdown" data-a="${p}">↓</button><button data-e="qdup" data-a="${p}" title="Dupliquer">⧉</button><button data-e="qdel" data-a="${p}" title="Supprimer">🗑</button></span></div>
    <div class="ed-grid">${champ('Question affichée', `${p}.question`)}${champ('Temps (s)', `${p}.temps`, 'num', `placeholder="${it.mode === 'buzzer' ? ED.cfg.tempsBuzzer : ED.cfg.tempsDefaut}"`)}</div>
    ${media}${rep}
    ${htmlVoixRec(`${p}.voixAudio`, 'Ma voix pour cette question')}
  </div>`;
}

/* ---------- événements ---------- */
function partsItem(p) { const [, i, , k] = p.split('.'); return [Number(i), Number(k)]; }
function saisieEd(e) {
  const t = e.target;
  if (t.dataset.g) { GEN[t.dataset.g] = t.value; return; }
  if (t.dataset.srch) { SRCH[t.dataset.srch] = Object.assign(SRCH[t.dataset.srch] || {}, { q: t.value }); return; }
  if (!t.dataset.f || t.type === 'checkbox' || t.tagName === 'SELECT') return;
  if (t.dataset.f === 'cfg.gainSonBonus' && $('#gainval')) $('#gainval').textContent = Math.round(t.value * 100) + ' %';
  appliquerChamp(t, false);
}
function changeEd(e) {
  const t = e.target;
  if (t.dataset.g) { GEN[t.dataset.g] = t.value; return; }
  if (t.dataset.eMedia) return changerMedia(t.dataset.eMedia, t.value);
  if (t.dataset.file) return fichierChoisi(t);
  if (t.dataset.f && (t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'range')) appliquerChamp(t, !!t.dataset.r);
  if (t.dataset.f && /\.lien$/.test(t.dataset.f)) remplirDepuisLien(t.dataset.f);
}
/* lien Spotify : accepte un lien open.spotify.com, une URI spotify:track:… ou le track ID seul */
function idSpotify(v) { const m = String(v || '').trim().match(/(?:track[/:])?([A-Za-z0-9]{22})(?![A-Za-z0-9])/); return m ? m[1] : null; }
async function remplirDepuisLien(path) {
  const id = idSpotify(lire(path));
  if (!id) return;
  ecrire(path, 'https://open.spotify.com/track/' + id); sauverEd();
  const mu = lire(path.replace(/\.lien$/, ''));
  if (SP.connecte()) {
    try {
      const t = await SP.api('GET', '/tracks/' + id);
      if (t && t.name) {
        const x = infosPiste(t); mu.artiste = x.artiste; mu.titre = x.titre;
        const pm = path.match(/^(m\.\d+\.items\.\d+)\.musique\.lien$/);
        if (pm) { const it = lire(pm[1]); if (it.mode !== 'choix' && it.mode !== 'estimation') it.reponse = `${x.artiste} – ${x.titre}`; }
        sauverEd(); toast('✅ ' + x.artiste + ' – ' + x.titre);
      } else toast('⚠️ Morceau introuvable avec cet ID');
    } catch (e) { toast('⚠️ ' + e.message); }
  } else toast('🔗 Lien enregistré (connecte Spotify pour remplir artiste et titre automatiquement)');
  rendreEd();
}
function appliquerChamp(t, rerendre) {
  let v = t.value;
  if (t.dataset.t === 'num') v = v === '' ? undefined : Number(v);
  else if (t.dataset.t === 'bool') v = t.checked;
  else if (t.dataset.t === 'liste') v = v.split(',').map(x => x.trim()).filter(Boolean);
  else if (t.dataset.t === 'lignes') { v = v.split('\n').map(x => x.trim()).filter(Boolean); if (!v.length) v = undefined; }
  ecrire(t.dataset.f, v);
  if (/\.mode$/.test(t.dataset.f)) normaliserItem(lire(t.dataset.f.replace(/\.mode$/, '')));
  sauverEd();
  if (rerendre || /\.titre$/.test(t.dataset.f) && /^m\.\d+\.titre$/.test(t.dataset.f)) { if (rerendre) rendreEd(); else { const side = $('.ed-side'); if (side) side.innerHTML = htmlCote(); } }
}
function changerMedia(p, type) {
  const it = lire(p);
  delete it.musique; delete it.emoji; delete it.image; delete it.zoom; delete it.effet; delete it.pixelDepart; delete it.zoomX; delete it.zoomY; delete it.zoomDepart;
  if (type === 'musique') it.musique = { artiste: '', titre: '', debut: '0:30' };
  if (type === 'emoji') it.emoji = '🎵';
  if (type === 'image') { it.image = ''; it.effet = 'pixel'; it.pixelDepart = 8; it.zoomX = '50%'; it.zoomY = '50%'; it.zoomDepart = 6; }
  sauverEd(); rendreEd();
}
async function fichierChoisi(t) {
  const f = t.files && t.files[0]; if (!f) return;
  try {
    if (t.dataset.file === 'audio') { await stockerMedia(t.dataset.a, f, 'voix'); toast('Voix importée ✅'); }
    else if (t.dataset.file === 'image') { const b = await reduireImage(f); await stockerMedia(t.dataset.a + '.image', b, 'img'); }
    else if (t.dataset.file === 'import') await importer(f);
    else if (t.dataset.file === 'musfile') { await stockerMedia(t.dataset.a + '.musique.fichier', f, 'mus'); const mu = lire(t.dataset.a + '.musique'); if (!mu.titre) mu.titre = f.name.replace(/\.[^.]+$/, ''); sauverEd(); toast('🎵 Fichier audio importé ✅'); }
  } catch (e) { toast('⚠️ ' + e.message, 5000); }
  rendreEd();
}
function reduireImage(f) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const max = 1200, r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => b ? res(b) : rej(new Error('Image illisible')), 'image/jpeg', 0.85);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => rej(new Error('Image illisible'));
    img.src = URL.createObjectURL(f);
  });
}

async function clicEd(e) {
  const sum = e.target.closest('summary'); if (sum) { GEN.ouvert = !sum.parentElement.open; return; }
  const b = e.target.closest('[data-e]'); if (!b) return;
  if (b.tagName === 'INPUT' && b.type !== 'radio') return;
  const a = b.dataset.a, act = b.dataset.e;
  SFX.init(); SP.activate();
  const M = ED.manches;
  switch (act) {
    case 'sel': ED.sel = ['cfg', 'voix', 'piques', 'regles'].includes(a) ? a : Number(a); MUSIC.stop(); $('#edmain') && ($('#edmain').scrollTop = 0); return rendreEd();
    case 'fermer': return fermerEditeur();
    case 'madd': M.push({ titre: 'Nouvelle manche', sousTitre: '', theme: 'fete', intro: '', items: [{ mode: 'choix', question: 'Nouvelle question', choix: ['Réponse A', 'Réponse B', 'Réponse C', 'Réponse D'], reponse: 0 }] }); ED.sel = M.length - 1; break;
    case 'mup': case 'mdown': { const i = +a, j = act === 'mup' ? i - 1 : i + 1; if (j < 0 || j >= M.length) return; [M[i], M[j]] = [M[j], M[i]]; if (ED.sel === i) ED.sel = j; else if (ED.sel === j) ED.sel = i; break; }
    case 'mdel': if (!confirm(`Supprimer la manche « ${M[+a].titre} » et ses questions ?`)) return; M.splice(+a, 1); ED.sel = M.length ? Math.min(+a, M.length - 1) : 'cfg'; break;
    case 'qadd': M[+a].items.push({ mode: 'choix', question: 'Nouvelle question', choix: ['Réponse A', 'Réponse B', 'Réponse C', 'Réponse D'], reponse: 0 }); break;
    case 'qup': case 'qdown': { const [i, k] = partsItem(a), L = M[i].items, j = act === 'qup' ? k - 1 : k + 1; if (j < 0 || j >= L.length) return; [L[k], L[j]] = [L[j], L[k]]; break; }
    case 'qdup': { const [i, k] = partsItem(a); M[i].items.splice(k + 1, 0, copie(M[i].items[k])); break; }
    case 'qdel': { const [i, k] = partsItem(a); if (!confirm('Supprimer cette question ?')) return; M[i].items.splice(k, 1); break; }
    case 'bonne': lire(a).reponse = +b.dataset.b; sauverEd(); return;
    case 'chadd': lire(a).choix.push('Nouvelle réponse'); break;
    case 'chdel': { const it = lire(a), j = +b.dataset.b; it.choix.splice(j, 1); if (it.reponse === j) it.reponse = 0; else if (it.reponse > j) it.reponse--; break; }
    case 'unfich': delete lire(a).musique.fichier; break;
    case 'unlien': delete lire(a).musique.lien; break;
    case 'ecoute': return ecouter(a);
    case 'stop': return MUSIC.stop();
    case 'tcm': case 'tcp': { const mu = lire(a).musique; mu.debut = fmtTemps(parseTime(mu.debut) + (act === 'tcp' ? 5000 : -5000)); majChamp(a + '.musique.debut', mu.debut); sauverEd(); return ecouter(a); }
    case 'marque': { if (!MUSIC.cur) { toast('Lance d\'abord l\'écoute ▶'); return; } const mu = lire(a).musique; mu.debut = fmtTemps(MUSIC.position()); majChamp(a + '.musique.debut', mu.debut); sauverEd(); toast('Départ réglé à ' + mu.debut); return; }
    case 'srch': return chercher(a);
    case 'srchmr': return chercherMr(a);
    case 'pickmr': { const km = a + '#mr', t = SRCH[km].res[+b.dataset.b], it = lire(a); it.musiqueReveal = Object.assign(it.musiqueReveal || {}, { artiste: t.artiste, titre: t.titre, lien: t.lien }); SRCH[km].res = null; break; }
    case 'emo': { const it = lire(a); it.emoji = (it.emoji || '') + b.dataset.b; break; }
    case 'emodel': { const it = lire(a); it.emoji = Array.from(new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(it.emoji || '')).map(x => x.segment).slice(0, -1).join(''); break; }
    case 'emocat': EMO_CAT = +b.dataset.b; rendreEd(); return;
    case 'pick': { const t = SRCH[a].res[+b.dataset.b], mu = lire(a).musique; Object.assign(mu, { artiste: t.artiste, titre: t.titre, lien: t.lien }); const it = lire(a); if (it.mode !== 'choix' && it.mode !== 'estimation') it.reponse = `${t.artiste} – ${t.titre}`; SRCH[a].res = null; break; }
    case 'zoompt': { const img = b.querySelector('img'); if (!img) return; const r = img.getBoundingClientRect(); const it = lire(a); it.zoomX = Math.round((e.clientX - r.left) / r.width * 100) + '%'; it.zoomY = Math.round((e.clientY - r.top) / r.height * 100) + '%'; break; }
    case 'rec': return enregistrer(a);
    case 'recplay': VOIX.stop(); VOIX.speak(null, lire(a), null, true); return;
    case 'recdel': ecrire(a, undefined); break;
    case 'apercu': {
      const L = (ED.cfg.piques && ED.cfg.piques[a] && ED.cfg.piques[a].length) ? ED.cfg.piques[a] : PIQUES[a];
      const ex = { n: 'Kevin', t: '2,4', x: 3, s: 's', v: '3000', r: '1606 m' };
      toast(L[Math.floor(Math.random() * L.length)].replace(/\{(\w)\}/g, (_, k) => ex[k] ?? ''), 5000); return;
    }
    case 'piquedef': if (ED.cfg.piques) delete ED.cfg.piques[a]; break;
    case 'testson': if (ED.cfg.sonBonus) { VOIX.stop(); jouerAudio(ED.cfg.sonBonus, undefined, Number(ED.cfg.gainSonBonus) || 1); } return;
    case 'ecoutemr': { const mr = lire(a).musiqueReveal || {}; if (!mr.artiste && !mr.lien) { toast('Renseigne d\'abord un morceau'); return; } if (!SP.connecte()) { toast('Connecte d\'abord Spotify'); return; } MUSIC.start(Object.assign({ duree: 15 }, mr)); return; }
    case 'ecoutemb': { const mb = ED.cfg.musiqueBonus || {}; if (!SP.connecte() && !mb.fichier) { toast('Connecte d\'abord Spotify'); return; } MUSIC.start(Object.assign({}, mb, { duree: 12 })); return; }
    case 'ecoutemf': { const mf = ED.cfg.musiqueFin || {}; if (!SP.connecte() && !mf.fichier) { toast('Connecte d\'abord Spotify'); return; } MUSIC.start(Object.assign({}, mf, { duree: 20 })); return; }
    case 'ecoutemc': { const mc = ED.cfg.musiqueClassement || {}; if (!SP.connecte() && !mc.fichier) { toast('Connecte d\'abord Spotify'); return; } MUSIC.start(Object.assign({}, mc, { duree: mc.duree || 20 })); return; }
    case 'radd': ED.cfg.regles.diapos.push({ emoji: '✨', titre: 'Nouvel écran', texte: '' }); break;
    case 'rdel': if (!confirm('Supprimer cet écran ?')) return; ED.cfg.regles.diapos.splice(+a, 1); break;
    case 'rup': case 'rdown': { const D = ED.cfg.regles.diapos, i = +a, j = act === 'rup' ? i - 1 : i + 1; if (j < 0 || j >= D.length) return; [D[i], D[j]] = [D[j], D[i]]; break; }
    case 'rdefaut': if (!confirm('Revenir aux textes d\'origine des règles ?')) return; ED.cfg.regles.diapos = copie(REGLES_DEFAUT); break;
    case 'testjingle': SFX.jingle(); return;
    case 'testvoix': VOIX.pick(); VOIX.stop(); VOIX.speak(ED.cfg.accueil || 'Bonsoir et bienvenue dans le grand quiz !', null, null, true); toast('Voix : ' + (VOIX.voice ? VOIX.voice.name : 'par défaut')); return;
    case 'gen': return generer(+a, b);
    case 'export': return exporter();
    case 'defaut':
      if (!confirm('Revenir au contenu d\'origine (contenu.js) ? Tes modifications seront perdues — pense à exporter une sauvegarde avant.')) return;
      LS.del('quizContenu'); ED.cfg = copie(window.CONFIG || {}); delete ED.cfg.spotifyClientId; ED.manches = copie(window.MANCHES || []); ED.sel = 'cfg'; break;
    default: return;
  }
  sauverEd(); rendreEd();
}
function majChamp(path, v) { const el = document.querySelector(`[data-f="${path}"]`); if (el) el.value = v; }

/* ---------- musique : écoute, recherche, générateur ---------- */
function ecouter(p) {
  const mu = lire(p).musique;
  if (!mu || (!mu.artiste && !mu.lien && !mu.fichier)) { toast('Renseigne d\'abord un morceau'); return; }
  if (!SP.connecte() && !mu.fichier) { toast('Connecte d\'abord Spotify (bouton en bas de l\'accueil)'); return; }
  MUSIC.start(Object.assign({}, mu, { duree: Math.max(10, mu.duree || ED.cfg.dureeExtrait || 20) }));
}
function infosPiste(t) { return { artiste: t.artists.map(a => a.name)[0], titre: propre(t.name), album: t.album && t.album.name, lien: 'https://open.spotify.com/track/' + t.id, duree: t.duration_ms }; }
async function chercherMr(p) {
  const km = p + '#mr', mr = lire(p).musiqueReveal || {};
  const q = (SRCH[km] && SRCH[km].q || '').trim() || [mr.artiste, mr.titre].join(' ').trim();
  if (!q) { toast('Tape un artiste ou un titre'); return; }
  if (!SP.connecte()) { toast('Connecte d\'abord Spotify (bouton en bas de l\'accueil)'); return; }
  try { const j = await SP.api('GET', '/search?type=track&limit=10&q=' + encodeURIComponent(q)); SRCH[km] = { q, res: ((j && j.tracks && j.tracks.items) || []).map(infosPiste) }; }
  catch (e) { toast('⚠️ ' + e.message); return; }
  rendreEd();
}
/* ---------- banque d'émojis ---------- */
let EMO_CAT = 0;
const EMOJIS = [
  ['😀 Visages', '😀 😂 🤣 😍 🥰 😘 😎 🤓 🤔 🤫 🤐 😴 🤯 🥳 😭 😡 🤬 😱 🥶 🥵 🤢 🤮 🤠 😈 👿 👻 💀 ☠️ 👽 🤖 💩 🤡 🙈 🙉 🙊'],
  ['👋 Gestes & gens', '👋 👍 👎 👊 ✊ 👏 🙌 🙏 🤝 💪 🦵 🦶 👂 👃 👀 👅 👄 💋 🧠 ❤️ 💔 👶 👦 👧 👨 👩 👴 👵 👮 👷 💂 🕵️ 🧑‍🍳 🧑‍🎤 🧑‍🚀 🧑‍🚒 👸 🤴 🦸 🦹 🧙 🧛 🧟 🧜 🧚 💃 🕺 👯 🏃 🚶 🧍 🛀 👫 👪'],
  ['🐶 Animaux & nature', '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🕷️ 🦂 🐢 🐍 🦎 🦖 🦕 🐙 🦑 🦐 🦀 🐠 🐟 🐬 🐳 🦈 🐊 🐅 🦓 🦍 🐘 🦒 🐪 🐄 🐑 🐐 🦌 🐕 🐈 🐓 🦃 🦚 🦜 🌵 🎄 🌲 🌴 🌱 🍀 🍁 🍂 🌹 🌻 🌸 🌍 🌙 ⭐ 🌟 ☀️ ⛅ 🌧️ ⛈️ 🌈 ❄️ ☃️ 🔥 💧 🌊'],
  ['🍔 Nourriture', '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🌽 🥕 🧄 🧅 🥔 🍞 🥐 🥖 🧀 🥚 🍳 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🥗 🍝 🍜 🍲 🍣 🍱 🍤 🍙 🍚 🍦 🍩 🍪 🎂 🍰 🧁 🍫 🍬 🍭 🍿 🥜 🍯 🥛 ☕ 🍵 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🍾 🧊'],
  ['⚽ Activités', '⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🏒 🏑 🥍 🏏 ⛳ 🏹 🎣 🥊 🥋 ⛸️ 🎿 ⛷️ 🏂 🏋️ 🤸 🤺 🏇 🏊 🏄 🚴 🧗 🏆 🥇 🥈 🥉 🏅 🎖️ 🎫 🎪 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎲 🎯 🎳 🎮 🎰 🧩'],
  ['🚗 Voyages & lieux', '🚗 🚕 🚙 🚌 🏎️ 🚓 🚑 🚒 🚚 🚜 🛵 🏍️ 🚲 🛴 🚂 🚆 🚇 🚊 ✈️ 🛫 🚁 🚀 🛸 ⛵ 🚤 🛳️ ⚓ 🚦 🗺️ 🗽 🗼 🏰 🏯 🏟️ 🎡 🎢 🎠 ⛲ 🏖️ 🏝️ 🏜️ 🌋 ⛰️ 🏔️ 🗻 🏕️ 🏠 🏡 🏢 🏥 🏦 🏨 🏫 ⛪ 🕌 🕍 🌆 🌃 🌉 🇨🇭 🇫🇷 🇮🇹 🇩🇪 🇪🇸 🇵🇹 🇬🇧 🇺🇸 🇧🇷 🇯🇵 🇨🇳 🇲🇽 🇨🇴 🇦🇷 🇯🇲 🇮🇳'],
  ['💡 Objets', '⌚ 📱 💻 ⌨️ 🖥️ 🖨️ 🕹️ 💽 💾 📷 📹 🎥 📞 ☎️ 📺 📻 ⏰ ⌛ 💡 🔦 🕯️ 💸 💵 💰 💳 💎 ⚖️ 🔧 🔨 ⚒️ 🛠️ ⛏️ 🔩 ⚙️ 🧱 🔫 💣 🔪 🗡️ ⚔️ 🛡️ 🚬 ⚰️ 🔮 💈 💊 💉 🧬 🦠 🌡️ 🚽 🚿 🛁 🔑 🗝️ 🚪 🛋️ 🛏️ 🧸 🎁 🎈 🎉 🎊 ✉️ 📦 📜 📅 📌 📎 ✂️ 🔒 🔓 👑 💍 👓 🕶️ 👔 👕 👖 👗 👙 👠 👟 🥾 🎩 🧢 🎓 💄 👜 🎒'],
  ['❤️ Symboles', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💕 💯 💢 💥 💫 💦 💨 🕳️ 💬 💭 💤 🎵 🎶 ➕ ➖ ✖️ ➗ ❓ ❗ ‼️ ⁉️ ✅ ❌ ⛔ 🚫 ⚠️ ♻️ 🔞 🆗 🆒 🆕 🆓 🔝 🔙 🔚 🔛 🔜 ⬆️ ⬇️ ⬅️ ➡️ 🔄 ⏩ ⏪ ▶️ ⏸️ ⏹️ 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟 #️⃣ 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ ☮️ ☯️ ✝️ ☪️ ✡️ 🕉️']
];
function htmlPaletteEmoji(p) {
  const c = EMOJIS[EMO_CAT] || EMOJIS[0];
  return `<details class="ed-emo" open><summary>😀 Banque d'émojis (clique pour ajouter)</summary>
    <div class="ed-emo-cats">${EMOJIS.map(([n], j) => `<button class="ed-mini ${j === EMO_CAT ? 'on' : ''}" data-e="emocat" data-a="${p}" data-b="${j}">${esc(n)}</button>`).join('')}<button class="ed-mini" data-e="emodel" data-a="${p}" title="Effacer le dernier émoji">⌫ Effacer</button></div>
    <div class="ed-emo-grid">${c[1].split(' ').map(x => `<button data-e="emo" data-a="${p}" data-b="${x}">${x}</button>`).join('')}</div>
    <p class="muted small">Astuce Windows : touche ⊞ Windows + point (.) pour ouvrir le clavier d'émojis complet, avec recherche.</p></details>`;
}
async function chercher(p) {
  const q = (SRCH[p] && SRCH[p].q || '').trim() || [lire(p).musique.artiste, lire(p).musique.titre].join(' ').trim();
  if (!q) { toast('Tape un artiste ou un titre'); return; }
  if (!SP.connecte()) { toast('Connecte d\'abord Spotify (bouton en bas de l\'accueil)'); return; }
  try {
    const j = await SP.api('GET', '/search?type=track&limit=10&q=' + encodeURIComponent(q));
    SRCH[p] = { q, res: ((j && j.tracks && j.tracks.items) || []).map(infosPiste) };
  } catch (e) { toast('⚠️ ' + e.message); return; }
  rendreEd();
}
async function generer(i, bouton) {
  if (!SP.connecte()) { toast('Connecte d\'abord Spotify (bouton en bas de l\'accueil)'); return; }
  const q = [STYLES[GEN.style][1], DECENNIES[GEN.dec][1], GEN.libre].filter(Boolean).join(' ').trim();
  if (!q) { toast('Choisis un style, une époque ou des mots-clés'); return; }
  const n = Math.max(1, Math.min(20, Number(GEN.n) || 6)), nbc = Number(GEN.nbc) || 4;
  bouton.disabled = true; bouton.textContent = '⏳ Recherche des morceaux…';
  try {
    let pool = [];
    const offs = melanger([0, 10, 20, 30, 40, 50]).slice(0, Math.min(6, Math.ceil((n + nbc * 2) / 8) + 2));
    for (const o of offs) {
      const j = await SP.api('GET', '/search?type=track&limit=10&offset=' + o + '&q=' + encodeURIComponent(q));
      pool.push(...((j && j.tracks && j.tracks.items) || []).map(infosPiste));
    }
    const vus = new Set(), vusT = new Set();
    pool = pool.filter(t => { const kt = norm(t.titre), k = kt + '|' + norm(t.artiste); if (vus.has(k) || vusT.has(kt) || !kt) return false; vus.add(k); vusT.add(kt); return true; });
    melanger(pool);
    if (!pool.length) throw new Error('Aucun morceau trouvé pour ce style — essaie d\'autres mots-clés');
    const choisis = pool.slice(0, Math.min(n, pool.length));
    const style = STYLES[GEN.style][0].replace(/ \(.*\)$/, ''), epoque = GEN.dec > 0 ? DECENNIES[GEN.dec][0] : '';
    const etiquette = [style !== 'Libre' ? style : '', epoque].filter(Boolean).join(' · ');
    for (const t of choisis) {
      const debut = GEN.dep === 'alea' ? fmtTemps((20 + Math.random() * Math.max(10, Math.min(60, t.duree / 1000 - 50))) * 1000) : fmtTemps(Number(GEN.dep) * 1000);
      const musique = { artiste: t.artiste, titre: t.titre, lien: t.lien, debut };
      let it;
      if (GEN.mode === 'titre' || GEN.mode === 'artiste') {
        const champ = GEN.mode === 'titre' ? x => x.titre : x => x.artiste, bonne = champ(t);
        const autres = [...new Set(pool.map(champ).filter(v => norm(v) !== norm(bonne)))];
        const choix = melanger([bonne, ...melanger(autres).slice(0, nbc - 1)]);
        it = { mode: 'choix', question: (GEN.mode === 'titre' ? 'Quel est ce titre ?' : 'Qui chante ?') + (etiquette ? ` (${etiquette})` : ''), musique, choix, reponse: choix.indexOf(bonne) };
      } else if (GEN.mode === 'ecrit') it = { mode: 'ecrit', question: 'Artiste ou titre ?' + (etiquette ? ` (${etiquette})` : ''), musique, reponse: `${t.artiste} – ${t.titre}`, accepte: [t.artiste, t.titre].map(x => x.toLowerCase()) };
      else it = { mode: 'buzzer', question: etiquette || 'Buzzez !', musique: Object.assign(musique, { duree: 40 }), reponse: `${t.artiste} – ${t.titre}` };
      ED.manches[i].items.push(it);
    }
    toast(`${choisis.length} question${choisis.length > 1 ? 's' : ''} ajoutée${choisis.length > 1 ? 's' : ''} ✅`);
  } catch (e) { toast('⚠️ ' + e.message, 6000); }
  GEN.ouvert = true;
  sauverEd(); rendreEd();
}

/* ---------- enregistrement de la voix ---------- */
async function enregistrer(path) {
  if (REC) { REC.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Enregistrement impossible dans ce navigateur'); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const mr = new MediaRecorder(stream); const morceaux = [];
    mr.ondataavailable = ev => { if (ev.data.size) morceaux.push(ev.data); };
    mr.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      REC = null; recPath = null;
      const blob = new Blob(morceaux, { type: mr.mimeType || 'audio/webm' });
      if (blob.size > 1000) { await stockerMedia(path, blob, 'voix'); toast('Voix enregistrée ✅'); }
      rendreEd();
    };
    VOIX.stop(); MUSIC.stop();
    REC = mr; recPath = path; mr.start();
    rendreEd();
  } catch (e) { toast('Micro indisponible : ' + e.message, 5000); REC = null; recPath = null; }
}

/* ---------- sauvegarde fichier ---------- */
const blobVersData = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
async function exporter() {
  const txt = JSON.stringify({ cfg: ED.cfg, manches: ED.manches });
  const media = {};
  for (const k of (txt.match(/idb:[A-Za-z0-9_]+/g) || []).map(x => x.slice(4))) { const b = await DB.get(k); if (b) media[k] = await blobVersData(b); }
  const blob = new Blob([JSON.stringify({ format: 'thebiggame', version: 1, cfg: ED.cfg, manches: ED.manches, media })], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'thebiggame-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  toast('Sauvegarde téléchargée 💾');
}
async function importer(f) {
  const d = JSON.parse(await f.text());
  if (!d || !Array.isArray(d.manches)) throw new Error('Fichier de sauvegarde invalide');
  for (const [k, data] of Object.entries(d.media || {})) { const b = await (await fetch(data)).blob(); await DB.put(k, b); MEDIA[k] = URL.createObjectURL(b); }
  ED.cfg = Object.assign({}, d.cfg); delete ED.cfg.spotifyClientId; ED.cfg.voix = Object.assign({ active: true, nom: '', vitesse: 0.95, hauteur: 0.9, lireQuestions: true, lireStats: true, coupee: false }, ED.cfg.voix || {});
  ED.manches = d.manches; ED.sel = 'cfg';
  sauverEd(); toast('Sauvegarde importée ✅');
}
window.ouvrirEditeur = ouvrirEditeur;
