'use strict';
/* =====================================================================
   LE GRAND QUIZ — moteur
   Trois rôles dans la même page :
     index.html            → écran principal (PC + télé) = l'hôte de la partie
     index.html?j=ID       → téléphone joueur
     index.html?a=ID       → téléphone admin (télécommande)
   Connexion directe entre appareils via PeerJS (WebRTC), sans serveur à soi.
   ===================================================================== */

let CFG = {}, MANCHES = [];
function appliquerContenu(cfg, manches) {
  CFG = Object.assign({
    titre: 'Le Grand Quiz', codeAdmin: '0000', pointsMax: 1000, tempsDefaut: 20,
    tempsBuzzer: 40, tempsBuzz: 5, dureeExtrait: 20, penaliteBuzz: 0,
    accueil: '', conclusion: '', accueilAudio: '', conclusionAudio: '', jingle: true, jingleAudio: ''
  }, cfg || {});
  CFG.points = Object.assign({ choix: 1000, ecrit: 1000, buzzer: 200, estimation: 1000, merite: 500 }, (cfg && cfg.points) || {});
  if (cfg && cfg.pointsMax && !(cfg.points && cfg.points.choix)) CFG.points.choix = CFG.points.ecrit = CFG.points.estimation = cfg.pointsMax;
  CFG.voix = Object.assign({ active: true, nom: '', vitesse: 0.95, hauteur: 0.9, lireQuestions: true, lireStats: true, coupee: false }, (cfg && cfg.voix) || {});
  MANCHES = manches || [];
}
appliquerContenu(window.CONFIG, window.MANCHES);

/* ---------- utilitaires ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const rid = n => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };
const SHAPES = ['▲', '◆', '●', '■', '★', '⬟'];
const COULEURS = ['#ff4d6d', '#4dabff', '#ffd23f', '#3ddc97', '#b388ff', '#ff9f43', '#00e5ff', '#ff6bd6', '#a3e635', '#f97316', '#60a5fa', '#f472b6'];
const params = new URLSearchParams(location.search);
const ROLE = params.get('j') ? 'joueur' : params.get('a') ? 'admin' : 'hote';
if (ROLE === 'hote') {
  const st = LS.get('quizContenu', null);
  if (st && Array.isArray(st.manches)) appliquerContenu(Object.assign({}, window.CONFIG, st.cfg, { spotifyClientId: (window.CONFIG || {}).spotifyClientId || (st.cfg || {}).spotifyClientId }), st.manches);
}

/* ---------- médias enregistrés (voix, images) dans le navigateur ---------- */
const DB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('thebiggame', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('media');
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => { const t = db.transaction('media', mode); const st = t.objectStore('media'); const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); });
  },
  put(k, blob) { return this.tx('readwrite', st => st.put(blob, k)); },
  get(k) { return this.tx('readonly', st => st.get(k)); },
  del(k) { return this.tx('readwrite', st => st.delete(k)); },
  keys() { return this.tx('readonly', st => st.getAllKeys()); }
};
const MEDIA = {};
function mediaUrl(src) { return src && String(src).startsWith('idb:') ? (MEDIA[String(src).slice(4)] || '') : src; }
async function chargerMedias() {
  try { for (const k of await DB.keys()) { if (!MEDIA[k]) { const b = await DB.get(k); if (b) MEDIA[k] = URL.createObjectURL(b); } } } catch (e) { }
}
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
function parseTime(t) {
  if (t == null || t === '') return 0;
  if (typeof t === 'number') return t * 1000;
  const p = String(t).split(':').map(Number);
  let s = 0; for (const x of p) s = s * 60 + (x || 0);
  return Math.round(s * 1000);
}
function baseUrl() { return location.origin + location.pathname; }
function extraParams() { const p = params.get('peer'); return p ? '&peer=' + encodeURIComponent(p) : ''; }
function peerOpts() {
  const p = params.get('peer');
  if (!p) return { debug: 1 };
  const [host, port] = p.split(':');
  return { host, port: +port || 9000, path: '/', secure: false, debug: 1 };
}
/* ---------- plein écran du navigateur ---------- */
const enPleinEcran = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function pleinEcran(forcer) {
  try {
    const d = document.documentElement;
    if (enPleinEcran() && !forcer) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (!enPleinEcran()) { const r = (d.requestFullscreen || d.webkitRequestFullscreen); if (r) { const p = r.call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); } }
  } catch (e) { }
}
function boutonPleinEcran() { // menu « ⋯ » toujours visible en haut à droite de l'écran principal
  const w = document.createElement('div'); w.id = 'menu3'; w.innerHTML = `<button id="b-menu3" title="Menu">⋯</button><div class="m3-liste hidden">
    <button data-m3="panel">🎛️ Télécommande sur l'ordi</button>
    <button data-m3="qradmin">📲 QR code de la télécommande</button>
    <button data-m3="qr">📱 QR code invités à la télé</button>
    <button data-m3="fs">⛶ Plein écran</button></div>`;
  document.body.appendChild(w);
  const liste = w.querySelector('.m3-liste');
  w.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target.id === 'b-menu3') { liste.classList.toggle('hidden'); return; }
    const b = e.target.closest('[data-m3]'); if (!b) return; liste.classList.add('hidden');
    const m = b.dataset.m3;
    if (m === 'panel') { panelOpen = !panelOpen; renderPanneau(); }
    else if (m === 'qradmin') actionHote({ dataset: { h: 'admin' } });
    else if (m === 'qr') { if (['lobby', 'reprise'].includes(S.phase)) toast('Le QR code invités est déjà affiché sur l\'accueil'); else commande('qr'); }
    else if (m === 'fs') pleinEcran();
  });
  document.addEventListener('click', () => liste.classList.add('hidden'));
}
function toast(msg, ms = 3500) {
  const t = $('#toast'); if (!t) return;
  if ([...t.children].some(x => x.textContent === msg)) return;
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
  t.appendChild(d); setTimeout(() => d.remove(), ms);
}
function qrSvg(text) {
  try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }
  catch (e) { return '<div>QR indisponible</div>'; }
}
function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } }
function couleurPour(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COULEURS[h % COULEURS.length]; }

/* ---------- thèmes & décor ---------- */
const THEMES = {
  fete: ['🎉', '🎈', '✨', '🎂', '🎊'],
  retro: ['📼', '🕺', '💿', '📻', '🎸', '🪩'],
  jazz: ['🎷', '🎺', '🎹', '🎶', '🍸'],
  nature: ['🍃', '🌿', '🌸', '🦋', '🌲', '🍂'],
  manga: ['⚡', '💥', '✨', '🌀', '❗'],
  mystere: ['🔍', '❓', '🕵️', '🗝️'],
  battle: ['🔥', '⚔️', '💥', '🏆', '⚡'],
  jungle: ['🌴', '🐒', '🦜', '🍌', '🐍', '🌿', '🐯']
};
let themeActuel = null;
function setTheme(name) {
  name = THEMES[name] ? name : 'fete';
  if (name === themeActuel) return;
  themeActuel = name;
  document.body.dataset.theme = name;
  const deco = $('#deco'); if (!deco) return;
  const em = THEMES[name], n = ROLE === 'hote' ? 16 : 7;
  let h = '';
  for (let i = 0; i < n; i++) {
    const left = Math.random() * 100, dur = 14 + Math.random() * 16, delay = -Math.random() * dur, size = 1.2 + Math.random() * 2.4;
    h += `<span style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s;font-size:${size}rem">${em[i % em.length]}</span>`;
  }
  deco.innerHTML = h;
}

/* ---------- confettis ---------- */
function confetti(ms = 4000) {
  const c = $('#confetti'); if (!c) return;
  const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const P = Array.from({ length: ROLE === 'hote' ? 200 : 70 }, () => ({
    x: Math.random() * c.width, y: -20 - Math.random() * c.height * .6, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4,
    r: 5 + Math.random() * 7, a: Math.random() * 6, va: (Math.random() - .5) * .3, col: `hsl(${Math.random() * 360},90%,60%)`
  }));
  const end = Date.now() + ms;
  (function f() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of P) {
      p.x += p.vx; p.y += p.vy; p.a += p.va;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.col; x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); x.restore();
      if (p.y > c.height && Date.now() < end) p.y = -10;
    }
    if (Date.now() < end + 3500) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height);
  })();
}

/* ---------- effets sonores (générés, aucun fichier) ---------- */
const SFX = {
  ctx: null,
  init() { if (!this.ctx) try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(f, d, type = 'sine', vol = .2, when = 0) {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .05);
  },
  tick() { this.tone(1000, .06, 'square', .05); },
  buzz() { this.tone(150, .55, 'sawtooth', .22); this.tone(112, .55, 'square', .12); },
  good() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .3, 'triangle', .16, i * .09)); },
  bad() { this.tone(240, .3, 'sawtooth', .12); this.tone(180, .5, 'sawtooth', .12, .2); },
  gong() { [196, 247, 294, 392].forEach((f, i) => this.tone(f, 1.6, 'sine', .12, i * .02)); },
  join() { this.tone(880, .12, 'triangle', .12); this.tone(1320, .18, 'triangle', .1, .08); },
  fanfare() { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, .28, 'triangle', .15, i * .14)); },
  bruit(d, vol = .2, when = 0, freq = 3000, q = .7) {
    const c = this.ctx; if (!c) return;
    const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + when;
    src.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    src.connect(f).connect(g).connect(c.destination); src.start(t); src.stop(t + d + .05);
  },
  jingle() {
    const mel = [[523, 0], [659, .12], [784, .24], [1047, .36], [784, .6], [1047, .72], [1319, .9]];
    mel.forEach(([f, t]) => { this.tone(f, .35, 'square', .07, t); this.tone(f / 2, .35, 'triangle', .12, t); });
    [0, .24, .48, .6, .72, .84].forEach(t => this.bruit(.12, .25, t, 1800, 1));
    [0, .48, .9].forEach(t => this.tone(70, .3, 'sine', .4, t));
    [1319, 1568, 2093].forEach(f => this.tone(f, 1.2, 'triangle', .06, .9));
    this.bruit(1.4, .18, .9, 6000, .5);
  },
  roulement() { for (let i = 0; i < 40; i++) this.bruit(.06, .05 + i * .006, i * .05, 1500, 1.2); this.bruit(1.6, .35, 2.05, 5000, .4); this.tone(60, .5, 'sine', .5, 2.05); },
  applaudissements() { for (let i = 0; i < 160; i++) this.bruit(.05 + Math.random() * .05, .05 + Math.random() * .12 * Math.min(1, (3.2 - i * .02)), Math.random() * 3.2, 1500 + Math.random() * 2500, 1.5); },
  trombone() {
    const c = this.ctx; if (!c) return;
    [[466, 0, .45], [440, .5, .45], [415, 1, .45], [392, 1.5, 1.3]].forEach(([f, w, d]) => {
      const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), t = c.currentTime + w;
      o.type = 'sawtooth'; o.frequency.value = f / 2; l.frequency.value = d > 1 ? 6 : 0; lg.gain.value = 4;
      l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(.12, t); g.gain.linearRampToValueAtTime(.001, t + d);
      o.connect(g).connect(c.destination); o.start(t); l.start(t); o.stop(t + d + .05); l.stop(t + d + .05);
    });
  },
  klaxon() { for (const t of [0, .45]) [440, 554, 659].forEach(f => this.tone(f, .38, 'sawtooth', .09, t)); },
  coffre() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => this.tone(f, .5, 'triangle', .12, i * .11)); [1568, 1976, 2349].forEach(f => this.tone(f, 1.6, 'sine', .07, .75)); },
  tada() { [523, 659, 784, 1047].forEach(f => this.tone(f, 1.2, 'triangle', .12, .15)); this.tone(392, .12, 'triangle', .12); }
};

/* ---------- voix de l'animateur ---------- */
const VOIX = {
  voice: null, audio: null,
  pick() {
    if (!('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang));
    const pref = (CFG.voix.nom || '').toLowerCase();
    let v = pref && vs.find(v => v.name.toLowerCase().includes(pref));
    v = v || vs.find(v => /natural|online|neural/i.test(v.name) && /henri|remy|rémy|thomas|antoine|gerard|gérard|jean|paul|fabrice|claude/i.test(v.name))
      || vs.find(v => /natural|online|neural/i.test(v.name))
      || vs.find(v => /google/i.test(v.name))
      || vs.find(v => /thomas|nicolas|daniel/i.test(v.name))
      || vs[0];
    this.voice = v || null;
  },
  liste() { return ('speechSynthesis' in window) ? speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang)).map(v => v.name) : []; },
  jeton: 0,
  stop() { this.jeton++; try { speechSynthesis.cancel(); } catch (e) { } if (this.audio) { this.audio.pause(); this.audio = null; } },
  speak(text, fichier, ensuite, forcer) {
    const fin = ensuite || (() => { });
    if (CFG.voix.coupee && !forcer) { fin(); return; }
    fichier = mediaUrl(fichier);
    if (fichier) {
      try { const a = new Audio(fichier); this.audio = a; a.onended = fin; a.onerror = fin; a.play().catch(fin); } catch (e) { fin(); }
      return;
    }
    if (!CFG.voix.active && !forcer || !text || !('speechSynthesis' in window)) { fin(); return; }
    if (!this.voice) this.pick();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR'; if (this.voice) u.voice = this.voice;
    u.rate = CFG.voix.vitesse; u.pitch = CFG.voix.hauteur;
    u.onend = fin; u.onerror = fin;
    speechSynthesis.speak(u);
  },
  // enchaîne plusieurs éléments (jingle, accueil, intro…) ; s'arrête si on passe à la suite
  suite(etapes) {
    this.stop(); const j = this.jeton;
    const go = i => { if (j !== this.jeton || i >= etapes.length) return; etapes[i](() => go(i + 1)); };
    go(0);
  }
};
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => VOIX.pick();

/* =====================================================================
   SPOTIFY (écran principal uniquement)
   ===================================================================== */
async function sha256b64url(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const SP = {
  tok: LS.get('quizSpTok', null), deviceId: LS.get('quizSpDevice', null), sdkDevice: null, player: null,
  status: '', cache: LS.get('quizUris', {}),
  scopes: 'streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state',
  connecte() { return !!this.tok; },
  async login() {
    if (!CFG.spotifyClientId) { toast('Ajoute ton Client ID Spotify dans contenu.js (voir LISEZMOI)', 6000); return; }
    const v = rid(64); LS.set('quizPkce', v);
    const ch = await sha256b64url(v);
    location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({
      client_id: CFG.spotifyClientId, response_type: 'code', redirect_uri: baseUrl(),
      code_challenge_method: 'S256', code_challenge: ch, scope: this.scopes
    });
  },
  logout() { this.tok = null; LS.del('quizSpTok'); this.status = 'Déconnecté'; },
  async handleRedirect() {
    const code = params.get('code'), err = params.get('error');
    if (!code && !err) return;
    history.replaceState(null, '', baseUrl() + (params.get('peer') ? '?peer=' + params.get('peer') : ''));
    if (err) { toast('Spotify : ' + err); return; }
    try {
      const r = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: baseUrl(), client_id: CFG.spotifyClientId, code_verifier: LS.get('quizPkce', '') })
      });
      const j = await r.json();
      if (j.access_token) { this.saveTok(j); toast('Spotify connecté ✅'); }
      else toast('Spotify : ' + (j.error_description || j.error || 'échec de connexion'), 6000);
    } catch (e) { toast('Spotify : ' + e.message); }
  },
  saveTok(j) {
    this.tok = { a: j.access_token, r: j.refresh_token || (this.tok && this.tok.r), exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000 };
    LS.set('quizSpTok', this.tok);
  },
  async token() {
    if (!this.tok) return null;
    if (Date.now() > this.tok.exp) {
      try {
        const r = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: this.tok.r, client_id: CFG.spotifyClientId })
        });
        const j = await r.json();
        if (j.access_token) this.saveTok(j); else { this.logout(); return null; }
      } catch (e) { return null; }
    }
    return this.tok.a;
  },
  async api(method, path, body) {
    const t = await this.token();
    if (!t) throw new Error('Spotify non connecté');
    const r = await fetch('https://api.spotify.com/v1' + path, {
      method, headers: Object.assign({ Authorization: 'Bearer ' + t }, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 204 || r.status === 202) return null;
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
    if (!r.ok) throw new Error((j && j.error && (j.error.message || j.error)) || ('HTTP ' + r.status));
    return j;
  },
  initPlayer() {
    if (this.player || !this.tok) return;
    window.onSpotifyWebPlaybackSDKReady = () => {
      this.player = new Spotify.Player({ name: CFG.titre, getOAuthToken: cb => this.token().then(cb), volume: 0.85 });
      this.player.addListener('ready', ({ device_id }) => {
        this.sdkDevice = device_id;
        if (!this.deviceId || this.deviceId === 'sdk') this.deviceId = null;
        this.status = 'Lecteur prêt dans ce navigateur'; onSpChange();
      });
      this.player.addListener('not_ready', () => { this.status = 'Lecteur hors ligne'; onSpChange(); });
      ['initialization_error', 'authentication_error', 'account_error', 'playback_error'].forEach(ev =>
        this.player.addListener(ev, ({ message }) => { this.status = 'Erreur : ' + message; onSpChange(); }));
      this.player.connect();
    };
    const s = document.createElement('script'); s.src = 'https://sdk.scdn.co/spotify-player.js'; document.head.appendChild(s);
    this.status = 'Chargement du lecteur…';
  },
  activate() { try { this.player && this.player.activateElement && this.player.activateElement(); } catch (e) { } },
  device() { return this.deviceId || this.sdkDevice; },
  async devices() { const j = await this.api('GET', '/me/player/devices'); return (j && j.devices) || []; },
  key(m) { return norm(m.artiste) + '|' + norm(m.titre); },
  async resolve(m) {
    if (m.uri) return { uri: m.uri };
    const lm = m.lien && (String(m.lien).match(/track[/:]([A-Za-z0-9]{22})/) || String(m.lien).trim().match(/^([A-Za-z0-9]{22})$/));
    if (lm) return { uri: 'spotify:track:' + lm[1], nom: m.titre, artiste: m.artiste };
    const k = this.key(m);
    if (this.cache[k]) return this.cache[k];
    const qs = [`track:${m.titre} artist:${m.artiste}`, `${m.artiste} ${m.titre}`];
    for (const q of qs) {
      const j = await this.api('GET', '/search?type=track&limit=5&q=' + encodeURIComponent(q));
      const its = (j && j.tracks && j.tracks.items) || [];
      const t = its.find(x => x.duration_ms > 60000) || its[0]; // évite les intros/extraits de quelques secondes
      if (t) {
        const res = { uri: t.uri, nom: t.name, artiste: t.artists.map(a => a.name).join(', '), album: t.album && t.album.name };
        this.cache[k] = res; LS.set('quizUris', this.cache); return res;
      }
    }
    return null;
  },
  async play(m, posMs) {
    const r = await this.resolve(m);
    if (!r) throw new Error('Morceau introuvable : ' + m.artiste + ' – ' + m.titre);
    const d = this.device();
    await this.api('PUT', '/me/player/play' + (d ? '?device_id=' + d : ''), { uris: [r.uri], position_ms: posMs });
  },
  async pause() { const d = this.device(); await this.api('PUT', '/me/player/pause' + (d ? '?device_id=' + d : '')); }
};
function onSpChange() { if (ROLE === 'hote') { lastHostKey = ''; broadcast(); } }

/* ---------- lecteur d'extraits (Spotify ou fichier) ---------- */
const MUSIC = {
  cur: null, audio: null, timer: null, t0: 0, played: 0, dur: 0, offset: 0, playing: false,
  async start(m) {
    await this.stop();
    this.cur = m; this.offset = parseTime(m.debut); this.dur = (m.duree || CFG.dureeExtrait) * 1000; this.played = 0;
    await this._play();
  },
  async _play() {
    const m = this.cur; if (!m) return;
    this.playing = true; this.t0 = Date.now();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.pause(), Math.max(this.dur - this.played, 300));
    try {
      if (m.fichier) {
        if (!this.audio) this.audio = new Audio();
        const src = mediaUrl(m.fichier);
        if (this.audioSrc !== src) { this.audio.src = src; this.audioSrc = src; }
        this.audio.currentTime = (this.offset + this.played) / 1000;
        await this.audio.play();
      } else await SP.play(m, this.offset + this.played);
    } catch (e) { toast('🎵 ' + e.message, 5000); }
  },
  async pause() {
    clearTimeout(this.timer);
    if (!this.cur || !this.playing) return;
    this.played += Date.now() - this.t0; this.playing = false;
    try { if (this.cur.fichier) { this.audio && this.audio.pause(); } else await SP.pause(); } catch (e) { }
  },
  async resume(extraMs) {
    if (!this.cur || this.playing) return;
    if (extraMs) this.dur = Math.max(this.dur, this.played + extraMs);
    if (this.played >= this.dur) return;
    await this._play();
  },
  async stop() { if (this.playing) await this.pause(); this.cur = null; },
  position() { return this.cur ? this.offset + this.played + (this.playing ? Date.now() - this.t0 : 0) : 0; },
  async replay() { if (this.cur) { const m = this.cur; await this.start(m); } }
};

/* =====================================================================
   HÔTE — écran principal, arbitre de la partie
   ===================================================================== */
let peer = null, hostId = null, peerReady = false, lastHostKey = '', panelOpen = false;
const CONNS = new Map();
let S = null;

function etatInitial() {
  return { phase: 'lobby', mi: -1, ii: -1, players: {}, answers: {}, startedAt: 0, deadline: 0, T: 0, remaining: 0,
    buzz: { who: null, until: 0, locked: [] }, reveal: null, prev: {}, mancheStart: {}, overlay: null, stats: {}, trophees: [] };
}
function sauver() {
  const { players, mi, ii, phase } = S;
  LS.set('quizState', { players, mi, ii, phase, mancheStart: S.mancheStart, stats: S.stats, test: S.test, bannis: S.bannis || [], bonusHist: S.bonusHist || [], poulpeManche: S.poulpeManche });
}
const avatarValide = a => typeof a === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a) && a.length < 80000;
// petit rond avec la photo du joueur (ou son initiale)
function av(p, cls = '') {
  if (!p) return '';
  return p.avatar ? `<img class="av ${cls}" src="${p.avatar}" alt="">` : `<span class="av av-i ${cls}" style="--c:${p.color}">${esc(((p.name || '?').match(/\p{L}|\p{N}/u) || [Array.from(p.name || '?')[0]])[0].toUpperCase())}</span>`;
}
const NB_TEST = 3; // en mode test : seulement les 3 premières questions de chaque manche
const manche = () => { const m = MANCHES[S.mi]; if (!m) return null; return S.test && m.items.length > NB_TEST ? Object.assign({}, m, { items: m.items.slice(0, NB_TEST) }) : m; };
const enEntrainement = () => !!(manche() && manche().entrainement);
// numéro affiché : les manches d'entraînement ne comptent pas
function numManche(mi = S.mi) { const m = MANCHES[mi]; if (!m) return ''; if (m.entrainement) return '0'; return String(MANCHES.slice(0, mi + 1).filter(x => !x.entrainement).length); }
const nbManchesReelles = () => MANCHES.filter(x => !x.entrainement).length;
const labelManche = (mi = S.mi) => MANCHES[mi] && MANCHES[mi].entrainement ? 'Entraînement' : 'Manche ' + numManche(mi);
const item = () => { const m = manche(); return m && m.items[S.ii] || null; };
const joueurs = () => Object.values(S.players);
const classement = () => joueurs().slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
function rangDe(pid) { const c = classement(); const i = c.findIndex(p => p.id === pid); return i < 0 ? null : i + 1; }
const connectes = () => joueurs().filter(p => p.on);
function texteReponse(it) {
  if (!it) return '';
  if (it.mode === 'choix') return it.choix[it.reponse];
  if (it.mode === 'estimation') return it.reponse + (it.unite ? ' ' + it.unite : '');
  if (it.mode === 'merite') return it.reponse || 'Question au mérite';
  return it.reponse || '';
}
function texteMusique(it) { return it && it.musique ? `${it.musique.artiste} – ${it.musique.titre}` : ''; }
function multiplicateur() { const m = manche(), it = item(); if (m && m.entrainement) return 0; return ((m && m.multiplicateur) || 1) * (it && it.double ? 2 : 1); }
const badgeDouble = it => it && it.double ? `<div class="badge-double">⚡ QUESTION DOUBLÉE ×2</div>` : '';
// Formule Kahoot : (1 − (temps ÷ chrono) ÷ 2) × points ; moins de 0,5 s = maximum. Réponse écrite : la vitesse compte moitié moins (il faut taper).
function ptsVitesse(ms, mode) {
  const P = CFG.points[mode] ?? 1000, poids = mode === 'ecrit' ? 0.25 : 0.5;
  const r = ms < 500 ? 0 : Math.min(ms / (S.T * 1000), 1);
  return Math.round(P * (1 - poids * r) * multiplicateur());
}

function libelleSuivant() {
  const m = manche();
  switch (S.phase) {
    case 'lobby': return MANCHES.length ? (reglesActives() ? '▶ Lancer la partie (règles)' : '▶ Lancer la partie') : '';
    case 'regles': return S.ri + 1 < reglesDiapos().length ? `▶ Règle suivante (${S.ri + 2}/${reglesDiapos().length})` : (MANCHES[0] && MANCHES[0].entrainement ? '▶ Lancer l\'entraînement' : '▶ Lancer la manche 1');
    case 'reprise': return '▶ Reprendre';
    case 'intro': return '▶ Première question';
    case 'compte': return '';
    case 'question': return '⏹ Arrêter le chrono';
    case 'validation': return item() && item().mode === 'merite' ? '🏁 Révéler les gagnants' : '✅ Valider et révéler';
    case 'reveal': return S.ii + 1 < m.items.length ? '▶ Question suivante' : (m.entrainement ? '▶ Fin de l\'entraînement : manche 1' : '🏆 Classement de la manche');
    case 'bonus': return S.bonus && S.bonus.etat === 'attente' ? '🎰 Lancer à sa place' : S.bonus && S.bonus.etat === 'fini' ? (m && m.pauseApres ? `☕ Lancer la pause (${m.pauseApres} min)` : '▶ Manche suivante') : '';
    case 'scores': if (S.mi + 1 < MANCHES.length && bonusPossible()) return '🎰 Bonus du dernier';
      return S.mi + 1 < MANCHES.length ? (m && m.pauseApres ? `☕ Lancer la pause (${m.pauseApres} min)` : '▶ Manche suivante') : '🏆 Podium final';
    case 'pause': return '▶ Reprendre la partie';
    case 'fin': return '🔁 Nouvelle partie (mêmes joueurs)';
    default: return '';
  }
}

function jouerAudio(f, fin = () => { }, gain = 1) {
  try {
    const a = new Audio(mediaUrl(f)); VOIX.audio = a; a.onended = fin; a.onerror = fin;
    // gain > 100 % : on passe par l'audio du navigateur pour amplifier
    if (gain !== 1) { SFX.init(); const c = SFX.ctx; if (c) { const src = c.createMediaElementSource(a), g = c.createGain(); g.gain.value = gain; src.connect(g).connect(c.destination); } else a.volume = Math.min(1, gain); }
    a.play().catch(fin);
  } catch (e) { fin(); }
}
function etapeJingle(m) {
  return fin => {
    const f = (m && m.jingleAudio) || CFG.jingleAudio;
    if (f) jouerAudio(f, fin);
    else if (CFG.jingle !== false) { SFX.jingle(); setTimeout(fin, 2300); }
    else { SFX.gong(); setTimeout(fin, 600); }
  };
}
/* ---------- manche 0 : règles du jeu (diapos à la télé) ---------- */
const REGLES_DEFAUT = [
  { emoji: '🎉', titre: 'Bienvenue dans {titre} !', texte: 'Une soirée, plusieurs jeux, un seul champion.\nVotre téléphone, c\'est votre manette : gardez-le allumé !' },
  { emoji: '🎮', titre: 'Les types de questions', texte: '🔵 Choix multiple : touchez la bonne réponse, le plus vite possible\n✍️ Réponse écrite : tapez l\'artiste, le titre ou la réponse\n🔴 Buzzer : le premier qui buzze répond à voix haute\n🔢 Estimation : le plus proche du bon chiffre gagne\n⭐ Question au mérite : la réponse la plus drôle ou la plus créative gagne des étoiles' },
  { emoji: '🏆', titre: 'Les points', texte: '✅ Bonne réponse : jusqu\'à {choix} points, plus vous êtes rapides, plus vous en gagnez\n🔴 Buzzer : {buzzer} points, mais un mauvais buzz coûte {penalite} points\n🔢 Estimation : le plus proche rafle le maximum\n⚡ Questions doublées : points ×2, guettez le badge !' },
  { emoji: '🎁', titre: 'Et quelques surprises…', texte: 'Entre les manches, il pourrait se passer des choses…\nRestez attentifs : rien n\'est jamais joué !' },
  { emoji: '🚀', titre: 'Que le meilleur gagne !', texte: 'Première manche dans un instant…' }
];
const reglesDiapos = () => (CFG.regles && Array.isArray(CFG.regles.diapos) && CFG.regles.diapos.length ? CFG.regles.diapos : REGLES_DEFAUT);
const reglesActives = () => !(CFG.regles && CFG.regles.actif === false) && reglesDiapos().length > 0;
const remplirRegle = t => String(t || '').replace(/\{(\w+)\}/g, (m, k) => ({ titre: CFG.titre, choix: CFG.points.choix, ecrit: CFG.points.ecrit, buzzer: CFG.points.buzzer, penalite: CFG.penaliteBuzz, estimation: CFG.points.estimation, merite: CFG.points.merite }[k] ?? m));
function htmlRegles() {
  const L = reglesDiapos(), d = L[S.ri] || {};
  return `<div class="regles">
    <div class="rg-num">Manche 0 · Règles du jeu · ${S.ri + 1}/${L.length}</div>
    <div class="rg-e">${esc(d.emoji || '')}</div>
    <h1 class="rg-titre">${esc(remplirRegle(d.titre))}</h1>
    <div class="rg-texte">${remplirRegle(d.texte).split('\n').filter(x => x.trim()).map((l, i) => `<div class="rg-l" style="--i:${i}">${esc(l)}</div>`).join('')}</div>
    <div class="rg-points">${L.map((_, i) => `<span class="${i === S.ri ? 'on' : ''}"></span>`).join('')}</div>
  </div>`;
}
function demarrerManche(mi, avecAccueil) {
  MUSIC.stop(); S.overlay = null;
  S.mi = mi; S.ii = -1; S.phase = 'intro'; S.reveal = null;
  S.mancheStart = Object.fromEntries(joueurs().map(p => [p.id, p.score]));
  const m = manche();
  setTheme(m.theme);
  const etapes = [etapeJingle(m)];
  if (avecAccueil && (CFG.accueil || CFG.accueilAudio)) etapes.push(fin => VOIX.speak(CFG.accueil, CFG.accueilAudio, fin));
  etapes.push(fin => VOIX.speak(m.intro || (m.titre + '. ' + (m.sousTitre || '')), m.introAudio, fin));
  VOIX.suite(etapes);
  broadcast();
}
function annulerPoints(cle) {
  const g = S.hist && S.hist[cle]; if (!g) return;
  for (const [pid, v] of Object.entries(g)) if (S.players[pid]) S.players[pid].score -= v;
  delete S.hist[cle];
}
function demarrerItem(ii) {
  VOIX.stop();
  S.ii = ii; const it = item(); S.overlay = null;
  S.run = (S.run || 0) + 1;
  annulerPoints(S.mi + '.' + ii);
  setTheme(manche().theme);
  S.answers = {}; S.reveal = null; S.buzz = { who: null, until: 0, locked: [] };
  S.T = it.temps || (it.mode === 'buzzer' ? CFG.tempsBuzzer : it.mode === 'merite' ? Math.max(CFG.tempsDefaut, 45) : CFG.tempsDefaut);
  S.lastTick = null; S.deadline = 0;
  MUSIC.stop();
  if (it.voixAudio) VOIX.speak(null, it.voixAudio);
  else if (CFG.voix.lireQuestions) VOIX.speak(it.question);
  const compte = CFG.compteARebours === false ? 0 : 3;
  if (compte) {
    S.phase = 'compte'; S.compteFin = Date.now() + compte * 1000; S.dernierBip = null;
    if (it.double) SFX.roulement();
    const run = S.run;
    setTimeout(() => { if (S.run === run && S.phase === 'compte') lancerQuestion(); }, compte * 1000);
    broadcast();
  } else lancerQuestion();
}
function lancerQuestion() {
  const it = item();
  S.startedAt = Date.now(); S.deadline = S.startedAt + S.T * 1000; S.phase = 'question';
  SFX.tone(1320, .35, 'square', .1);
  if (it.musique) MUSIC.start(Object.assign({}, it.musique, it.mode === 'buzzer' && !it.musique.duree ? { duree: S.T } : {}));
  else { // musique d'ambiance de la manche (ex. images mystère) : reprend là où elle s'était arrêtée
    const mf = manche() && manche().musiqueFond;
    if (mf && (mf.lien || mf.artiste || mf.fichier)) {
      S.fondMs = S.fondMs || {}; const deja = S.fondMs[S.mi] || 0;
      const mi = S.mi; MUSIC.start(Object.assign({}, mf, { debut: String((parseTime(mf.debut) + deja) / 1000), duree: S.T + 1 }));
      MUSIC._fondMi = mi;
    }
  }
  setTimeout(robotsJouent, 50);
  broadcast();
}
function finQuestion() {
  if (S.phase !== 'question') return;
  const it = item();
  S.deadline = 0;
  if (it.mode === 'merite') { S.phase = 'validation'; broadcast(); return; }
  if (it.mode === 'ecrit') {
    const cles = (it.accepte && it.accepte.length ? it.accepte : String(it.reponse || '').split(/[–—-]/)).map(norm).filter(Boolean);
    for (const a of Object.values(S.answers)) a.ok = cles.some(k => norm(a.v).includes(k));
    S.phase = 'validation';
    broadcast();
  } else reveler();
}
function reveler(buzzWinner) {
  const it = item();
  const fond = !it.musique && MUSIC._fondMi === S.mi && MUSIC.cur;
  MUSIC.pause();
  if (fond) { S.fondMs = S.fondMs || {}; S.fondMs[S.mi] = (S.fondMs[S.mi] || 0) + MUSIC.played; MUSIC._fondMi = null; }
  S.prev = Object.fromEntries(joueurs().map(p => [p.id, p.score]));
  const gains = {}, ok = {};
  if (it.mode === 'choix') {
    for (const [pid, a] of Object.entries(S.answers)) { ok[pid] = a.v === it.reponse; gains[pid] = ok[pid] ? ptsVitesse(a.ms, 'choix') : 0; }
  } else if (it.mode === 'ecrit') {
    for (const [pid, a] of Object.entries(S.answers)) { ok[pid] = !!a.ok; gains[pid] = ok[pid] ? ptsVitesse(a.ms, 'ecrit') : 0; }
  } else if (it.mode === 'merite') {
    for (const [pid, a] of Object.entries(S.answers)) { const n = a.etoiles || 0; ok[pid] = n > 0; gains[pid] = Math.round(n * CFG.points.merite * multiplicateur()); }
  } else if (it.mode === 'estimation') {
    const rep = Number(it.reponse);
    const L = Object.entries(S.answers).map(([pid, a]) => ({ pid, v: Number(a.v), d: Math.abs(Number(a.v) - rep) })).filter(x => isFinite(x.v)).sort((a, b) => a.d - b.d);
    let rang = 0;
    L.forEach((x, i) => {
      if (i > 0 && x.d > L[i - 1].d) rang = i;
      let p = Math.max(0, 1 - rang * 0.25) * CFG.points.estimation;
      if (x.d === 0) p += CFG.points.estimation / 2;
      gains[x.pid] = Math.round(p * multiplicateur()); ok[x.pid] = rang === 0;
    });
  } else if (it.mode === 'buzzer') {
    if (buzzWinner) { ok[buzzWinner] = true; gains[buzzWinner] = Math.round(CFG.points.buzzer * multiplicateur()); }
    for (const pid of S.buzz.locked) { ok[pid] = false; if (CFG.penaliteBuzz && !enEntrainement()) gains[pid] = -CFG.penaliteBuzz; }
  }
  if (S.champi) { if (gains[S.champi] > 0) gains[S.champi] *= 2; S.champiUtilise = S.champi; S.champi = null; }
  for (const p of joueurs()) {
    const g = gains[p.id] || 0;
    p.score += g; p.last = g;
    if (enEntrainement()) { /* l'entraînement ne compte pas pour les séries */ }
    else if (ok[p.id]) p.streak = (p.streak || 0) + 1; else if (S.answers[p.id] || S.buzz.locked.includes(p.id) || it.mode !== 'buzzer') p.streak = 0;
  }
  // statistiques pour les « trophées » entre les manches (pas pendant l'entraînement)
  if (!enEntrainement()) for (const [pid, a] of Object.entries(S.answers)) {
    const st = statsDe(pid); st.n++; st.ms += a.ms;
    if (ok[pid]) { st.bonnes++; if (st.rapide == null || a.ms < st.rapide) st.rapide = a.ms; }
    if (it.mode === 'estimation') { const d = Math.abs(Number(a.v) - Number(it.reponse)); const ecart = d / Math.max(1, Math.abs(Number(it.reponse))); if (!st.pire || ecart > st.pire.ecart) st.pire = { ecart, v: a.v, rep: texteReponse(it) }; }
  }
  if (it.mode !== 'buzzer' && !enEntrainement()) for (const p of connectes()) if (!S.answers[p.id]) statsDe(p.id).rate++;
  if (buzzWinner && !enEntrainement()) { const st = statsDe(buzzWinner); st.bonnes++; st.buzzBons++; if (S.buzzMs && (st.rapide == null || S.buzzMs < st.rapide)) st.rapide = S.buzzMs; }
  if (!enEntrainement()) for (const p of joueurs()) { const st = statsDe(p.id); st.serieMax = Math.max(st.serieMax, p.streak || 0); }
  const dist = it.mode === 'choix' ? it.choix.map((_, i) => Object.values(S.answers).filter(a => a.v === i).length) : null;
  const estim = it.mode === 'estimation' ? Object.entries(S.answers).map(([pid, a]) => ({ name: (S.players[pid] || {}).name, v: a.v, d: Math.abs(Number(a.v) - Number(it.reponse)) })).sort((a, b) => a.d - b.d) : null;
  S.reveal = { gains, ok, dist, estim, gagnant: buzzWinner || null };
  (S.hist || (S.hist = {}))[S.mi + '.' + S.ii] = gains;
  S.phase = 'reveal';
  if (Object.values(ok).some(Boolean)) SFX.good(); else SFX.bad();
  // à la révélation, la musique continue jusqu'à ce que l'animateur passe à la suite
  if (it.musique) setTimeout(() => MUSIC.resume(10 * 60000), 400);
  else if (it.musiqueReveal && (it.musiqueReveal.artiste || it.musiqueReveal.lien)) { const run = S.run; setTimeout(() => { if (S.run === run && S.phase === 'reveal') MUSIC.start(Object.assign({}, it.musiqueReveal, { duree: 600 })); }, 500); }
  broadcast();
}
function statsDe(pid) { return S.stats[pid] || (S.stats[pid] = { n: 0, ms: 0, bonnes: 0, rapide: null, buzzFaux: 0, buzzBons: 0, serieMax: 0, pire: null, rate: 0 }); }
const nomDe = pid => (S.players[pid] || {}).name || '?';
const sec = ms => (ms / 1000).toFixed(1).replace('.', ',');
const PIQUES = {
  flash: [
    '{n} a répondu en {t} s. Des doigts en fibre optique.',
    '{t} s pour {n}… On demande un contrôle antidopage.',
    '{n} a répondu avant même la fin de la question. Suspect.',
    '{n} : {t} s. Plus rapide qu\'un vu sans réponse.'],
  sniper: [
    '{n} : {x} bonnes réponses. Ça vise la tête, ça rate jamais.',
    '{n} enchaîne les bonnes réponses comme des freestyles en loop.',
    '{x} bonnes réponses pour {n}. Le reste du groupe prend des notes.',
    '{n} : {x} sur le compteur. Calme-toi, c\'est un anniversaire.'],
  feu: [
    '{n} : {x} d\'affilée. Quelqu\'un appelle les pompiers ?',
    '{x} de suite pour {n}. Le mode « tête d\'affiche » est activé.',
    '{n} est chaud bouillant : {x} bonnes réponses à la suite.'],
  kamikaze: [
    '{n} : {x} buzz raté{s}. Le buzzer a porté plainte.',
    '{n} buzze d\'abord, réfléchit jamais. {x} raté{s}.',
    'Confiance en soi : 100 %. Réponses justes : 0 %. Signé {n} ({x} buzz raté{s}).',
    '{n} a buzzé {x} fois dans le vide. Respect pour l\'audace.'],
  tortue: [
    '{n} : {t} s en moyenne. Il répond en 3G dans un tunnel.',
    '{t} s de moyenne pour {n}. Il relit la question au ralenti.',
    '{n} prend son temps : {t} s par réponse. Tranquille, c\'est pas un sprint.',
    'On attend toujours une réponse de {n}… ({t} s de moyenne)'],
  acote: [
    '{n} a dit {v}. Réponse : {r}. Le GPS a lâché.',
    '{n} : {v} au lieu de {r}. Même en arrondissant, non.',
    '{v} ?! {n}, la réponse c\'était {r}. Grosse pensée.'],
  touriste: [
    '{n} n\'a pas répondu à {x} question{s}. Venu pour l\'apéro.',
    '{x} question{s} sans réponse pour {n}. Le téléphone est en mode avion ?',
    '{n} : {x} réponse{s} dans le vent. Spectateur VIP.'],
  lanterne: [
    '{n} ferme la marche. Le podium, c\'est de l\'autre côté.',
    '{n} est dernier, mais dernier avec style.',
    '{n} en bas du classement. On appelle ça une stratégie de remontada.',
    'Dernier : {n}. Pas grave, l\'important c\'est le gâteau.'],
  remontada: [
    '{n} : +{x} sur la manche. La remontada est en cours.',
    '+{x} pour {n} sur cette manche. Ça sent le hold-up.',
    '{n} a pris {x} points en une manche. Les autres, réveillez-vous.']
};
const TROPHEES_INFO = [
  ['flash', '⚡', 'Flash', 'la réponse juste la plus rapide', '{n} = prénom · {t} = secondes'],
  ['sniper', '🎯', 'Sniper', 'le plus de bonnes réponses', '{n} = prénom · {x} = nombre de bonnes réponses'],
  ['feu', '🔥', 'En feu', 'la plus longue série (3 ou plus)', '{n} = prénom · {x} = longueur de la série'],
  ['kamikaze', '💥', 'Kamikaze du buzzer', 'le plus de buzz ratés', '{n} = prénom · {x} = buzz ratés · {s} = « s » si plusieurs'],
  ['tortue', '🐢', 'La tortue', 'le plus lent en moyenne', '{n} = prénom · {t} = secondes en moyenne'],
  ['acote', '🙈', 'Complètement à côté', 'la pire estimation', '{n} = prénom · {v} = sa réponse · {r} = la bonne réponse'],
  ['touriste', '😴', 'Le touriste', 'le plus de questions sans répondre', '{n} = prénom · {x} = questions ratées · {s} = « s » si plusieurs'],
  ['lanterne', '🏮', 'Lanterne rouge', 'le dernier du classement', '{n} = prénom'],
  ['remontada', '📈', 'Remontada', 'le plus de points gagnés sur la manche (hors leader)', '{n} = prénom · {x} = points gagnés']
];
const tropheeActif = cle => !(CFG.trophees && CFG.trophees[cle] === false);
function phrasesDe(cle) { const p = CFG.piques && CFG.piques[cle]; return Array.isArray(p) && p.length ? p : PIQUES[cle]; }
function pique(cle, vars) {
  const L = phrasesDe(cle), t = L[Math.floor(Math.random() * L.length)];
  return t.replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '');
}
function calculerTrophees() {
  const E = Object.entries(S.stats).filter(([pid]) => S.players[pid]);
  const max = (f, filtre = () => true) => { let best = null; for (const [pid, st] of E) { if (!filtre(st)) continue; const v = f(st); if (v != null && (best == null || v > best.v)) best = { pid, v, st }; } return best; };
  const T = [], pl = x => x > 1 ? 's' : '';
  const flash = max(st => st.rapide == null ? null : -st.rapide);
  if (flash && tropheeActif('flash')) T.push({ e: '⚡', t: 'Flash', d: pique('flash', { n: nomDe(flash.pid), t: sec(-flash.v) }) });
  const sniper = max(st => st.bonnes, st => st.bonnes > 1);
  if (sniper && tropheeActif('sniper')) T.push({ e: '🎯', t: 'Sniper', d: pique('sniper', { n: nomDe(sniper.pid), x: sniper.v }) });
  const feu = max(st => st.serieMax, st => st.serieMax >= 3);
  if (feu && tropheeActif('feu')) T.push({ e: '🔥', t: 'En feu', d: pique('feu', { n: nomDe(feu.pid), x: feu.v }) });
  const kami = max(st => st.buzzFaux, st => st.buzzFaux >= 1);
  if (kami && tropheeActif('kamikaze')) T.push({ e: '💥', t: 'Kamikaze du buzzer', d: pique('kamikaze', { n: nomDe(kami.pid), x: kami.v, s: pl(kami.v) }) });
  const tortue = max(st => st.ms / st.n, st => st.n >= 2);
  if (tortue && E.length > 1 && tropheeActif('tortue')) T.push({ e: '🐢', t: 'La tortue', d: pique('tortue', { n: nomDe(tortue.pid), t: sec(tortue.v) }) });
  const cote = max(st => st.pire ? st.pire.ecart : null, st => st.pire && st.pire.ecart > 0.15);
  if (cote && tropheeActif('acote')) T.push({ e: '🙈', t: 'Complètement à côté', d: pique('acote', { n: nomDe(cote.pid), v: cote.st.pire.v, r: cote.st.pire.rep }) });
  const tour = max(st => st.rate, st => st.rate >= 2);
  if (tour && tropheeActif('touriste')) T.push({ e: '😴', t: 'Le touriste', d: pique('touriste', { n: nomDe(tour.pid), x: tour.v, s: pl(tour.v) }) });
  const c = classement();
  if (c.length >= 3 && tropheeActif('lanterne')) T.push({ e: '🏮', t: 'Lanterne rouge', d: pique('lanterne', { n: c[c.length - 1].name }) });
  if (S.phase !== 'fin' && c.length >= 3 && tropheeActif('remontada')) {
    let best = null; for (const p of c.slice(1)) { const d = p.score - (S.mancheStart[p.id] ?? 0); if (d > 0 && (!best || d > best.d)) best = { p, d }; }
    const leaderDelta = c[0].score - (S.mancheStart[c[0].id] ?? 0);
    if (best && best.d > leaderDelta) T.push({ e: '📈', t: 'Remontada', d: pique('remontada', { n: best.p.name, x: best.d }) });
  }
  for (const t of T) t.p = t.d;
  return T;
}
/* ---------- bonus du dernier (machine à sous) ---------- */
const BONUS = [
  { id: 'carapace', e: '🐢', nom: 'Carapace', desc: 'Le premier perd 300 points !' },
  { id: 'eclair', e: '⚡', nom: 'Éclair', desc: 'Tous les autres perdent 200 points, et toi tu en gagnes 200 !' },
  { id: 'fusee', e: '🚀', nom: 'Fusée', desc: '+500 points direct !' },
  { id: 'champi', e: '🍄', nom: 'Champignon', desc: 'Tes points comptent double à la prochaine question !' },
  { id: 'aimant', e: '🧲', nom: 'Aimant', desc: 'Tu piques 300 points au joueur juste devant toi !' },
  { id: 'poulpe', e: '🐙', nom: 'Poulpe', desc: 'Jet d\'encre ! Pendant la prochaine manche, l\'écran des autres est taché au début de chaque question.' }
];
const BONUS_TOURNE = 12000; // durée du tirage (suspense)
function bonusPossible() { return CFG.bonus !== false && S.mi + 1 < MANCHES.length && joueurs().length >= 2 && !(S.bonusHist || []).some(b => b.mi === S.mi + 1); }
function lancerPhaseBonus() {
  MUSIC.stop();
  const c = classement(), dernier = c[c.length - 1];
  S.phase = 'bonus'; S.bonus = { pid: dernier.id, etat: 'attente', res: null, deltas: [] };
  SFX.klaxon();
  if (dernier.bot) setTimeout(() => { if (S.phase === 'bonus' && S.bonus.etat === 'attente') tirerBonus(); }, 2500);
  broadcast();
}
function tirerBonus() {
  if (S.phase !== 'bonus' || S.bonus.etat !== 'attente') return;
  S.bonus.etat = 'tourne'; S.bonus.debut = Date.now();
  // chaque bonus ne sort qu'une fois dans la partie
  const sortis = (S.bonusHist || []).map(x => x.res);
  // le poulpe ne sert que si la manche suivante est surtout en choix multiple :
  // il est tiré au sort une seule fois parmi ces moments-là, et y tombe forcément
  const avantChoix = i => { const n = MANCHES[i + 1]; return !!n && n.items.filter(x => x.mode === 'choix').length * 2 >= n.items.length; };
  if (S.poulpeManche === undefined) {
    const possibles = MANCHES.map((_, i) => i).filter(i => i >= S.mi && i + 1 < MANCHES.length && avantChoix(i));
    S.poulpeManche = possibles.length ? possibles[Math.floor(Math.random() * possibles.length)] : -1;
  }
  let res;
  if (S.mi === S.poulpeManche && !sortis.includes('poulpe')) res = 'poulpe';
  else {
    let dispo = BONUS.filter(x => x.id !== 'poulpe' && !sortis.includes(x.id)); if (!dispo.length) dispo = BONUS.filter(x => x.id !== 'poulpe');
    res = dispo[Math.floor(Math.random() * dispo.length)].id;
  }
  S.bonus.res = res;
  const mb = CFG.musiqueBonus;
  if (mb && (mb.lien || mb.artiste || mb.fichier)) MUSIC.start(Object.assign({}, mb, { duree: BONUS_TOURNE / 1000 + 1 }));
  const run = S.bonus.debut;
  setTimeout(() => { if (S.phase === 'bonus' && S.bonus.debut === run) revelerBonus(); }, BONUS_TOURNE);
  broadcast();
}
function revelerBonus() {
  const b = S.bonus, moi = S.players[b.pid]; if (!moi) return;
  MUSIC.stop();
  const c = classement(), d = [];
  const ajoute = (p, v) => { if (!p || !v) return; p.score += v; d.push({ name: p.name, v, color: p.color }); };
  switch (b.res) {
    case 'carapace': if (c[0] && c[0].id !== moi.id) ajoute(c[0], -300); break;
    case 'eclair': for (const p of joueurs()) if (p.id !== moi.id) ajoute(p, -200); ajoute(moi, 200); break;
    case 'fusee': ajoute(moi, 500); break;
    case 'champi': S.champi = moi.id; break;
    case 'aimant': { const i = c.findIndex(p => p.id === moi.id); const devant = c[i - 1]; if (devant) { ajoute(devant, -300); ajoute(moi, 300); } break; }
    case 'poulpe': S.encre = { pid: moi.id, mi: S.mi + 1 }; break;
  }
  b.deltas = d; b.etat = 'fini';
  (S.bonusHist || (S.bonusHist = [])).push({ mi: S.mi + 1, res: b.res, name: moi.name });
  const sb = CFG.sonBonus;
  if (sb) jouerAudio(sb, undefined, Number(CFG.gainSonBonus) || 1); else SFX.coffre();
  confetti(2500);
  broadcast();
}
function htmlBonus() {
  const b = S.bonus, p = S.players[b.pid] || {};
  const res = BONUS.find(x => x.id === b.res);
  if (b.etat === 'fini' && res) return `
    <div class="bonus fini">
      <div class="bonus-qui">${esc(p.name)} obtient…</div>
      <div class="bonus-objet">${res.e}</div>
      <div class="bonus-nom">${esc(res.nom)} !</div>
      <div class="bonus-desc">${esc(res.desc)}</div>
      <div class="gains">${b.deltas.map((x, i) => `<div class="gain" style="--c:${x.color};--i:${i}">${esc(x.name)} <b>${x.v > 0 ? '+' : ''}${x.v}</b></div>`).join('')}</div>
    </div>`;
  return `
    <div class="bonus">
      <h1 class="titre-jeu">🎰 Le bonus du dernier</h1>
      <div class="bonus-qui">${av(p, 'av-l')} <span class="bonus-nomj" style="--c:${p.color}">${esc(p.name)}</span> ${b.etat === 'attente' ? 'peut lancer la machine depuis son téléphone !' : 'tente sa chance…'}</div>
      <div class="machine machine-1 ${b.etat}"><div class="rouleau"><span id="rl0">❓</span></div></div>
      <div class="bonus-liste">${BONUS.map(x => `<span title="${esc(x.desc)}">${x.e} ${esc(x.nom)}</span>`).join('')}</div>
    </div>`;
}
function boucleBonus(now) {
  const b = S.bonus; if (!b || b.etat !== 'tourne') return;
  const t = now - b.debut, res = BONUS.find(x => x.id === b.res);
  const arrets = [BONUS_TOURNE * 0.97]; // une seule roue : le résultat n'apparaît qu'à la toute fin
  for (let i = 0; i < 1; i++) {
    const el = $('#rl' + i); if (!el) continue;
    if (t >= arrets[i]) { if (el.textContent !== res.e) { el.textContent = res.e; el.parentElement.classList.add('arret'); SFX.tone(220 + i * 110, .25, 'square', .12); } continue; }
    // ralentit progressivement avant l'arrêt
    const reste = arrets[i] - t, pas = reste < 1200 ? 450 : reste < 2500 ? 260 : reste < 4000 ? 160 : 80;
    if (!el._t || now - el._t > pas) { el._t = now; let e; do { e = BONUS[Math.floor(Math.random() * BONUS.length)].e; } while (e === el.textContent); el.textContent = e; SFX.tone(900, .03, 'square', .03); }
  }
}
function afficherScores() {
  MUSIC.stop(); VOIX.stop();
  S.phase = 'scores'; S.prev = Object.assign({}, S.mancheStart); S.overlay = null;
  const T = calculerTrophees();
  for (let i = T.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [T[i], T[j]] = [T[j], T[i]]; }
  S.trophees = T.slice(0, 3);
  SFX.fanfare();
  const mc = CFG.musiqueClassement;
  if (mc && (mc.lien || mc.artiste || mc.fichier)) { const mi = S.mi; setTimeout(() => { if (S.phase === 'scores' && S.mi === mi) MUSIC.start(Object.assign({}, mc, { duree: mc.duree || 20 })); }, 1200); }
  if (S.trophees[0] && CFG.voix.lireStats) setTimeout(() => { if (S.phase === 'scores') VOIX.speak(S.trophees[0].p); }, 2500);
  broadcast();
}
function finPartie() {
  MUSIC.stop();
  S.phase = 'fin'; setTheme('fete'); S.trophees = calculerTrophees().slice(0, 4);
  const c = classement();
  SFX.fanfare(); setTimeout(() => confetti(7000), 600);
  const mf = CFG.musiqueFin; // musique du podium final
  if (mf && (mf.lien || mf.artiste || mf.fichier)) setTimeout(() => { if (S.phase === 'fin') MUSIC.start(Object.assign({}, mf, { duree: mf.duree || 600 })); }, 1800);
  if (c[0]) VOIX.speak((CFG.conclusion || 'Bravo {gagnant} !').replace('{gagnant}', c[0].name), CFG.conclusionAudio);
  broadcast();
}

function commande(cmd, arg) {
  SFX.init();
  const m = manche(), it = item();
  switch (cmd) {
    case 'next':
      if (S.phase === 'lobby') { if (reglesActives()) { S.phase = 'regles'; S.ri = 0; setTheme('fete'); SFX.jingle(); broadcast(); return; } demarrerManche(0, true); return; }
      if (S.phase === 'regles') { if (S.ri + 1 < reglesDiapos().length) { S.ri++; SFX.tone(660, .12, 'triangle', .1); broadcast(); return; } demarrerManche(0, true); return; }
      if (S.phase === 'reprise') { if (S.mi < 0) demarrerManche(0); else if (S.ii + 1 < m.items.length) demarrerItem(S.ii + 1); else afficherScores(); return; }
      if (S.phase === 'intro') return demarrerItem(0);
      if (S.phase === 'question') return finQuestion();
      if (S.phase === 'validation') return reveler();
      if (S.phase === 'reveal') return S.ii + 1 < m.items.length ? demarrerItem(S.ii + 1) : (m.entrainement && S.mi + 1 < MANCHES.length ? demarrerManche(S.mi + 1) : afficherScores());
      if (S.phase === 'scores' && bonusPossible()) return lancerPhaseBonus();
      if (S.phase === 'bonus') { if (S.bonus.etat === 'attente') return tirerBonus(); if (S.bonus.etat !== 'fini') return; }
      if ((S.phase === 'scores' || S.phase === 'bonus') && S.mi + 1 < MANCHES.length && m.pauseApres) { S.phase = 'pause'; S.pauseFin = Date.now() + m.pauseApres * 60000; S.pauseSonnee = false; SFX.tada(); broadcast(); return; }
      if (S.phase === 'pause' || S.phase === 'bonus') return demarrerManche(S.mi + 1);
      if (S.phase === 'scores') return S.mi + 1 < MANCHES.length ? demarrerManche(S.mi + 1) : finPartie();
      if (S.phase === 'fin') return commande('reset', 'garder');
      return;
    case 'relancer': if (S.ii >= 0 && ['compte', 'question', 'buzz', 'validation', 'reveal'].includes(S.phase)) demarrerItem(S.ii); return;
    case 'passer':
      if (S.phase === 'intro') return demarrerItem(0);
      if (['compte', 'question', 'buzz', 'validation', 'reveal'].includes(S.phase)) return S.ii + 1 < m.items.length ? demarrerItem(S.ii + 1) : (m.entrainement && S.mi + 1 < MANCHES.length ? demarrerManche(S.mi + 1) : afficherScores());
      return;
    case 'precedente':
      if (S.phase === 'regles') { if (S.ri > 0) { S.ri--; broadcast(); } return; }
      if (['scores', 'reveal', 'question', 'compte', 'buzz', 'validation'].includes(S.phase)) {
        if (S.phase === 'scores') return demarrerItem(m.items.length - 1);
        if (S.ii > 0) return demarrerItem(S.ii - 1);
      }
      if (['intro', 'compte', 'question', 'buzz', 'validation', 'reveal'].includes(S.phase) && (S.phase === 'intro' || S.ii <= 0) && S.mi > 0) { S.mi--; setTheme(manche().theme); return demarrerItem(manche().items.length - 1); }
      return;
    case 'juste': if (S.phase === 'buzz' && S.buzz.who) reveler(S.buzz.who); return;
    case 'faux':
      if (S.phase !== 'buzz') return;
      if (!enEntrainement()) statsDe(S.buzz.who).buzzFaux++;
      S.buzz.locked.push(S.buzz.who); S.buzz.who = null;
      SFX.bad();
      if (connectes().every(p => S.buzz.locked.includes(p.id))) return reveler();
    if (S.test) { const libres = joueurs().filter(p => p.bot && !S.buzz.locked.includes(p.id)); const run = S.run; if (libres.length && Math.random() < .7) setTimeout(() => { if (S.run === run && S.phase === 'question') traiter({ role: 'joueur', pid: libres[0].id }, { t: 'buzz' }); }, 2500 + Math.random() * 4000); }
      S.phase = 'question'; S.deadline = Date.now() + S.remaining;
      MUSIC.resume(S.remaining);
      broadcast(); return;
    case 'etoile': {
      const p = S.players[arg]; if (!p) return;
      if (S.phase === 'validation' && it && it.mode === 'merite' && S.answers[arg]) { S.answers[arg].etoiles = (S.answers[arg].etoiles || 0) + 1; SFX.tone(1568, .2, 'triangle', .12); broadcast(); return; }
      const pts = enEntrainement() ? 0 : CFG.points.merite; p.score += pts;
      if (S.ii >= 0) { const cle = S.mi + '.' + S.ii; (S.hist || (S.hist = {}))[cle] = S.hist[cle] || {}; S.hist[cle][arg] = (S.hist[cle][arg] || 0) + pts; }
      S.flash = { id: rid(4), pid: arg, name: p.name, pts };
      const fid = S.flash.id; setTimeout(() => { if (S.flash && S.flash.id === fid) { S.flash = null; broadcast(); } }, 3800);
      SFX.tada(); confetti(1800); broadcast(); return;
    }
    case 'etoilemoins': if (S.answers[arg] && S.answers[arg].etoiles) { S.answers[arg].etoiles--; broadcast(); } return;
    case 'toggle': if (S.answers[arg]) { S.answers[arg].ok = !S.answers[arg].ok; broadcast(); } return;
    case 'sfx': if (['jingle', 'roulement', 'applaudissements', 'trombone', 'klaxon', 'tada', 'buzz'].includes(arg)) { if (arg === 'jingle' && CFG.jingleAudio) jouerAudio(CFG.jingleAudio); else SFX[arg](); } return;
    case 'test': modeTest(!S.test); return;
    case 'pause': MUSIC.pause(); return;
    case 'play': MUSIC.cur ? MUSIC.resume(15000) : (it && it.musique && MUSIC.start(it.musique)); return;
    case 'replay': if (it && it.musique) MUSIC.start(it.musique); return;
    case 'voix': VOIX.stop(); return;
    case 'pts': { const [pid, d] = String(arg).split(':'); if (S.players[pid]) { S.players[pid].score += Number(d); broadcast(); } return; }
    case 'kick': case 'ban': {
      if (S.phase === 'buzz' && S.buzz.who === arg) commande('faux');
      for (const [c, i] of CONNS) if (i.pid === arg) { try { c.send({ t: cmd === 'ban' ? 'banni' : 'kicked' }); } catch (e) { } i.pid = null; i.role = null; }
      if (cmd === 'ban') (S.bannis || (S.bannis = [])).push(arg);
      delete S.players[arg]; if (S.stats) delete S.stats[arg]; delete S.answers[arg]; broadcast(); return;
    }
    case 'renommer': {
      const k = String(arg).indexOf(':'), pid = String(arg).slice(0, k), nom = String(arg).slice(k + 1).trim().slice(0, 16);
      if (S.players[pid] && nom) { S.players[pid].name = nom; broadcast(); } return;
    }
    case 'vider':
      for (const [c, i] of CONNS) if (i.role === 'joueur') { try { c.send({ t: 'kicked' }); } catch (e) { } i.pid = null; i.role = null; }
      S.players = {}; S.stats = {}; S.answers = {}; S.test = false; broadcast(); return;
    case 'debannir': S.bannis = []; broadcast(); return;
    case 'nouveausalon':
      MUSIC.stop(); VOIX.stop();
      for (const [c] of CONNS) { try { c.send({ t: 'kicked' }); } catch (e) { } }
      S = etatInitial(); setTheme('fete'); LS.del('quizHostId'); LS.del('quizState');
      peerReady = false; lastHostKey = ''; CONNS.clear();
      try { peer.destroy(); } catch (e) { }
      setTimeout(demarrerPeer, 400); renderHote(); toast('Nouveau salon : nouveau QR code 🔁'); return;
    case 'goto': { const n = Number(arg); if (MANCHES[n]) demarrerManche(n); return; }
    case 'classement': S.overlay = S.overlay === 'classement' ? null : 'classement'; broadcast(); return;
    case 'terminer': if (!['lobby', 'reprise', 'fin'].includes(S.phase)) { VOIX.stop(); finPartie(); } return;
    case 'qr': if (['lobby', 'reprise'].includes(S.phase)) return; S.overlay = S.overlay === 'qr' ? null : 'qr'; broadcast(); return;
    case 'reset': MUSIC.stop(); VOIX.stop(); S.champi = null; S.encre = null; const pl = S.players, enTest = S.test; S = etatInitial();
      if (arg === 'garder') { S.players = pl; S.test = enTest; for (const p of joueurs()) { p.score = 0; p.last = 0; p.streak = 0; } }
      setTheme('fete'); broadcast(); return;
  }
}

function onMessage(conn, d) {
  const info = CONNS.get(conn); if (!info || !d || typeof d !== 'object') return;
  traiter(info, d, conn);
}

/* ---------- mode test : des robots jouent à la place des copains ---------- */
const ROBOTS = [['bot1', '🤖 Robo-Bob'], ['bot2', '🤖 Zoé-Tron'], ['bot3', '🤖 Max-3000']];
function modeTest(actif) {
  if (actif) {
    S.test = true;
    for (const [id, name] of ROBOTS) S.players[id] = { id, name, score: 0, last: 0, streak: 0, color: couleurPour(id + 'x'), on: true, bot: true };
    toast('🧪 Mode test : 3 robots ont rejoint la partie · 3 questions par manche');
  } else {
    S.test = false;
    for (const [id] of ROBOTS) delete S.players[id];
    if (S.stats) for (const [id] of ROBOTS) delete S.stats[id];
  }
  broadcast();
}
function robotsJouent() {
  if (!S.test) return;
  const it = item(), run = S.run;
  const bots = joueurs().filter(p => p.bot);
  if (it.mode === 'buzzer') {
    const b = bots[Math.floor(Math.random() * bots.length)];
    setTimeout(() => { if (S.run === run && S.phase === 'question') traiter({ role: 'joueur', pid: b.id }, { t: 'buzz' }); }, 3000 + Math.random() * 6000);
    return;
  }
  for (const b of bots) {
    setTimeout(() => {
      if (S.run !== run || S.phase !== 'question') return;
      let v;
      if (it.mode === 'choix') v = Math.random() < .6 ? it.reponse : Math.floor(Math.random() * it.choix.length);
      else if (it.mode === 'estimation') v = Math.round(Number(it.reponse) * (0.6 + Math.random() * 0.8));
      else if (it.mode === 'merite') v = ['Un poulet qui part en vacances sur la lune', 'Bip bop, je suis un robot', 'La réponse D, comme d\'habitude'][Math.floor(Math.random() * 3)];
      else v = Math.random() < .5 ? (it.accepte && it.accepte[0]) || it.reponse : 'aucune idée';
      traiter({ role: 'joueur', pid: b.id }, { t: 'answer', v });
    }, 1500 + Math.random() * S.T * 600);
  }
}
function traiter(info, d, conn) {
  if (d.t === 'join') {
    const pid = String(d.pid || '').slice(0, 20); if (!pid) return;
    if (S.bannis && S.bannis.includes(pid)) { try { conn && conn.send({ t: 'banni' }); } catch (e) { } return; }
    let name = String(d.name || '').trim().slice(0, 16) || 'Joueur';
    for (const [c, i] of CONNS) if (c !== conn && i.pid === pid) { i.pid = null; i.role = null; }
    const pris = joueurs().some(p => p.id !== pid && norm(p.name) === norm(name));
    if (pris) { let k = 2; while (joueurs().some(p => norm(p.name) === norm(name + ' ' + k))) k++; name = name + ' ' + k; }
    const neuf = !S.players[pid];
    S.players[pid] = Object.assign(S.players[pid] || { id: pid, score: 0, last: 0, streak: 0, color: couleurPour(pid) }, { name, on: true });
    if (avatarValide(d.avatar)) S.players[pid].avatar = d.avatar;
    info.role = 'joueur'; info.pid = pid;
    if (neuf) { SFX.join(); if (S.mi >= 0) S.mancheStart[pid] = 0; }
    broadcast(); return;
  }
  if (d.t === 'answer' && info.pid && S.phase === 'question') {
    const it = item(); if (!it || it.mode === 'buzzer' || S.answers[info.pid]) return;
    let v = d.v;
    if (it.mode === 'choix') { v = Number(v); if (!(v >= 0 && v < it.choix.length)) return; }
    else if (it.mode === 'estimation') { v = Number(String(v).replace(',', '.')); if (!isFinite(v)) return; }
    else v = String(v).slice(0, it.mode === 'merite' ? 140 : 80);
    S.answers[info.pid] = { v, ms: Date.now() - S.startedAt };
    const tous = connectes().length && connectes().every(p => S.answers[p.id]);
    if (tous) finQuestion(); else broadcast();
    return;
  }
  if (d.t === 'avatar' && info.pid && S.players[info.pid]) { if (avatarValide(d.avatar)) S.players[info.pid].avatar = d.avatar; else delete S.players[info.pid].avatar; lastHostKey = ''; broadcast(); return; }
  if (d.t === 'tirer' && info.pid && S.phase === 'bonus' && S.bonus && S.bonus.pid === info.pid) { tirerBonus(); return; }
  if (d.t === 'buzz' && info.pid && S.phase === 'question') {
    const it = item(); if (!it || it.mode !== 'buzzer' || S.buzz.locked.includes(info.pid)) return;
    S.phase = 'buzz'; S.buzz.who = info.pid; S.buzz.until = Date.now() + CFG.tempsBuzz * 1000;
    S.remaining = Math.max(3000, S.deadline - Date.now()); S.deadline = 0; S.buzzMs = Date.now() - S.startedAt;
    MUSIC.pause(); SFX.buzz();
    broadcast(); return;
  }
  if (d.t === 'admin') {
    if (String(d.code) !== String(CFG.codeAdmin)) { conn.send({ t: 'refuse' }); return; }
    if (info.role !== 'admin') { info.role = 'admin'; }
    if (d.cmd && d.cmd !== 'hello') commande(d.cmd, d.arg); else broadcast();
  }
}

function vueJoueur(pid) {
  const m = manche(), it = item(), p = S.players[pid];
  const v = {
    t: 'state', phase: S.phase, titre: CFG.titre, theme: S.phase === 'fin' || !m ? 'fete' : m.theme,
    manche: m && { n: numManche(), titre: m.titre, sousTitre: m.sousTitre || '', x: m.multiplicateur || 1, entr: !!m.entrainement },
    item: it && { k: S.mi + '.' + S.ii + '.' + S.run, mode: it.mode, question: it.question, choix: it.mode === 'choix' ? it.choix : null, unite: it.unite || '', musique: !!it.musique, double: !!it.double },
    remaining: S.phase === 'question' && S.deadline ? S.deadline - Date.now() : null, total: S.T * 1000,
    me: p ? { name: p.name, score: p.score, rank: rangDe(pid), answered: !!S.answers[pid], locked: S.buzz.locked.includes(pid), color: p.color, streak: p.streak || 0 } : null,
    nb: joueurs().length
  };
  if (S.phase === 'regles') v.regle = remplirRegle((reglesDiapos()[S.ri] || {}).titre);
  if (S.phase === 'bonus' && S.bonus) { const res = BONUS.find(x => x.id === S.bonus.res); v.bonus = { me: S.bonus.pid === pid, name: (S.players[S.bonus.pid] || {}).name, etat: S.bonus.etat, res: S.bonus.etat === 'fini' && res ? { e: res.e, nom: res.nom, desc: res.desc } : null, delta: (S.bonus.deltas.find(x => x.name === (p || {}).name) || {}).v || 0 }; }
  if (S.phase === 'question' && S.encre && S.encre.mi === S.mi && S.encre.pid !== pid) v.encre = true;
  if (S.flash) v.etoile = { id: S.flash.id, me: S.flash.pid === pid, name: S.flash.name, pts: S.flash.pts };
  if (S.phase === 'buzz') { const w = S.players[S.buzz.who]; v.buzz = { name: w ? w.name : '?', me: S.buzz.who === pid, remaining: S.buzz.until - Date.now() }; }
  if (S.phase === 'reveal' && S.reveal) v.reveal = { ok: !!S.reveal.ok[pid], gain: S.reveal.gains[pid] || 0, reponse: texteReponse(it), musique: texteMusique(it), participe: pid in S.reveal.ok || !!S.answers[pid] };
  if (S.phase === 'fin') v.podium = classement().slice(0, 3).map(p => ({ name: p.name, score: p.score }));
  return v;
}
function vueAdmin() {
  const m = manche(), it = item();
  return {
    t: 'admin', phase: S.phase, next: libelleSuivant(), titre: CFG.titre,
    manche: m && { n: numManche(), titre: m.titre, total: m.items.length },
    manches: MANCHES.map(x => x.titre), ii: S.ii,
    item: it && { mode: it.mode, question: it.question, reponse: texteReponse(it), musique: texteMusique(it) },
    answers: Object.entries(S.answers).map(([pid, a]) => ({ pid, name: (S.players[pid] || {}).name || '?', v: it && it.mode === 'choix' ? (SHAPES[a.v] + ' ' + it.choix[a.v]) : a.v, ok: a.ok, etoiles: a.etoiles || 0, s: (a.ms / 1000).toFixed(1) })),
    buzz: S.phase === 'buzz' ? { name: (S.players[S.buzz.who] || {}).name } : null,
    locked: S.buzz.locked.map(pid => (S.players[pid] || {}).name),
    players: classement().map(p => ({ id: p.id, name: p.name, score: p.score, on: p.on, color: p.color, bot: !!p.bot, avatar: p.avatar })), nbBannis: (S.bannis || []).length, overlay: S.overlay,
    nbRep: Object.keys(S.answers).length, nbOn: connectes().length,
    spotify: SP.connecte() ? (SP.status || 'connecté') : 'non connecté', test: !!S.test,
    bonusHist: (S.bonusHist || []).map(x => { const b = BONUS.find(y => y.id === x.res) || {}; return `M${x.mi} · ${b.e} ${b.nom} → ${x.name}`; })
  };
}

function broadcast() {
  sauver();
  for (const [conn, info] of CONNS) {
    if (!conn.open) continue;
    try {
      if (info.role === 'admin') conn.send(vueAdmin());
      else if (info.role === 'joueur' && info.pid && S.players[info.pid]) conn.send(vueJoueur(info.pid));
    } catch (e) { }
  }
  renderHote();
}

function demarrerPeer() {
  hostId = LS.get('quizHostId', null) || ('quiz-' + rid(8));
  LS.set('quizHostId', hostId);
  peer = new Peer(hostId, peerOpts());
  peer.on('open', () => { peerReady = true; lastHostKey = ''; renderHote(); });
  peer.on('connection', conn => {
    CONNS.set(conn, { role: null, pid: null });
    conn.on('open', () => { try { conn.send({ t: 'info', titre: CFG.titre }); } catch (e) { } });
    conn.on('data', d => onMessage(conn, d));
    conn.on('close', () => {
      const i = CONNS.get(conn); CONNS.delete(conn);
      if (i && i.pid && S.players[i.pid] && ![...CONNS.values()].some(x => x.pid === i.pid)) S.players[i.pid].on = false;
      broadcast();
    });
  });
  peer.on('disconnected', () => { setTimeout(() => { try { peer.reconnect(); } catch (e) { } }, 1500); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') { LS.del('quizHostId'); toast('Identifiant déjà utilisé, nouveau QR code…'); peer.destroy(); setTimeout(demarrerPeer, 500); return; }
    if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { peerReady = false; lastHostKey = ''; renderHote(); toast('Connexion réseau perdue, nouvelle tentative…'); }
  });
}

const fmtMinSec = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function boucleHote() {
  const now = Date.now();
  if (S.phase === 'question' && S.deadline) {
    const rem = S.deadline - now;
    const bar = $('#tbar'), txt = $('#ttxt');
    if (bar) bar.style.width = Math.max(0, rem / (S.T * 1000) * 100) + '%';
    if (txt) txt.textContent = Math.max(0, Math.ceil(rem / 1000));
    const sec = Math.ceil(rem / 1000);
    if (sec <= 5 && sec > 0 && sec !== S.lastTick) { S.lastTick = sec; SFX.tick(); }
    if (rem <= 0) finQuestion();
  }
  if (S.phase === 'question') dessinerPixel();
  if (S.phase === 'bonus') boucleBonus(now);
  if (S.phase === 'pause') {
    const r = Math.max(0, S.pauseFin - now), el = $('#pcount');
    if (el) el.textContent = r ? fmtMinSec(r) : 'C\'est reparti !';
    if (!r && !S.pauseSonnee) { S.pauseSonnee = true; SFX.jingle(); }
  }
  if (S.phase === 'compte') {
    const n = Math.ceil((S.compteFin - now) / 1000), el = $('#ccount');
    if (n !== S.dernierBip && n > 0) { S.dernierBip = n; SFX.tone(n === 1 ? 880 : 660, .18, 'square', .1); if (el) { el.textContent = n; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); } }
  }
  if (S.phase === 'buzz') {
    const rem = Math.max(0, S.buzz.until - now), el = $('#bcount');
    if (el) { const s = Math.ceil(rem / 1000); el.textContent = s > 0 ? s : '⏰'; }
  }
}

/* ---------- rendu écran principal ---------- */
function cleHote() {
  const lob = (S.test ? 'T' : '') + (S.phase === 'lobby' || S.phase === 'reprise' ? joueurs().map(p => p.name + p.on).join(',') + peerReady + SP.status + SP.connecte() : '');
  return [S.phase, S.ri, S.mi, S.ii, S.run, S.bonus ? S.bonus.etat : '', S.flash ? S.flash.id : '', S.phase === 'validation' ? JSON.stringify(Object.values(S.answers).map(a => a.etoiles || 0)) : '', S.buzz.who, S.buzz.locked.length, lob, S.overlay].join('|');
}
function renderHote() {
  if (document.title !== CFG.titre) document.title = CFG.titre;
  const k = cleHote();
  if (k !== lastHostKey) {
    lastHostKey = k;
    $('#app').innerHTML = (S.test ? '<div class="bandeau-test">🧪 MODE TEST</div>' : '') + htmlHote()
      + (S.flash ? `<div class="flash-merite"><div class="fm-e">⭐</div><div class="fm-t">Point mérite !</div>${av(S.players[S.flash.pid], 'av-xl')}<div class="fm-n" style="--c:${(S.players[S.flash.pid] || {}).color}">${esc(S.flash.name)}</div><div class="fm-p">+${S.flash.pts}</div></div>` : '') + (S.overlay === 'classement' && S.phase !== 'scores' ? `<div class="ovl-classement">${htmlBoard(false)}</div>` : '')
      + (S.overlay === 'qr' && !['lobby', 'reprise'].includes(S.phase) ? `<div class="ovl-qr"><h2>📱 Rejoindre la partie</h2><div class="qr">${qrSvg(baseUrl() + '?j=' + hostId + extraParams())}</div><p>Scanne pour (re)rejoindre — ton score est gardé si tu reprends le même téléphone</p></div>` : '');
    apresRenduHote();
  }
  const a = $('#answered');
  if (a) a.textContent = `${Object.keys(S.answers).length} / ${connectes().length} réponses`;
  const box = $('#repondus');
  if (box) for (const pid of Object.keys(S.answers)) {
    if (box.querySelector(`[data-pid="${CSS.escape(pid)}"]`)) continue;
    const p = S.players[pid]; if (!p) continue;
    const d = document.createElement('div'); d.className = 'rep-chip'; d.dataset.pid = pid; d.style.setProperty('--c', p.color);
    d.innerHTML = `${av(p)} <b>${esc(p.name)}</b> a répondu`; box.appendChild(d); SFX.tone(1180, .08, 'triangle', .08);
  }
  renderPanneau();
  majSalon();
}
function htmlHote() {
  const m = manche(), it = item();
  const joinUrl = baseUrl() + '?j=' + hostId + extraParams();
  switch (S.phase) {
    case 'lobby': case 'reprise': return `
      <div class="lobby">
        <div class="card lobby-qr">
          <h1 class="titre-jeu">${esc(CFG.titre)}</h1>
          <p class="sub">${S.phase === 'reprise' ? 'Partie en pause — rescanne pour revenir' : 'Scanne pour rejoindre la partie'}</p>
          <div class="qr">${peerReady ? qrSvg(joinUrl) : '<div class="spinner"></div>'}</div>
          <div class="url">${peerReady ? esc(joinUrl) : 'Connexion au réseau…'}</div>
        </div>
        <div class="lobby-joueurs">
          <h2>Joueurs <span class="pill">${joueurs().length}</span></h2>
          <div class="bulles">${joueurs().map((p, i) => `<div class="bulle ${p.on ? '' : 'off'}" style="--c:${p.color};--i:${i}">${av(p)}${esc(p.name)}</div>`).join('') || '<p class="muted">Personne pour l\'instant…</p>'}</div>
          <p class="attente">En attente du lancement…</p>
        </div>
      </div>
      <div class="setup">
        <button data-h="edit" class="b-edit">✏️ Paramètres du jeu</button>
        <button data-h="spotify">🎵 Spotify : ${SP.connecte() ? esc(SP.status || 'connecté') : 'se connecter'}</button>
        <button data-h="prep">🎧 Vérifier les musiques</button>
        <button data-h="admin">📱 Télécommande</button>
        <button data-h="salon">👥 Salon</button>
        <button data-h="test" class="${S.test ? 'b-test-on' : ''}">${S.test ? '🧪 Quitter le mode test' : '🧪 Mode test'}</button>
        <button data-h="panel">⚙️ Panneau</button>
      </div>`;
    case 'intro': return `
      <div class="intro">
        <div class="intro-num">${m.entrainement ? 'Manche 0 · Entraînement' : `Manche ${numManche()}<span>/${nbManchesReelles()}</span>`}</div>
        ${m.entrainement ? '<div class="x2 entr">Pour tester : 0 point !</div>' : ''}
        <h1 class="intro-titre">${esc(m.titre)}</h1>
        <p class="intro-sub">${esc(m.sousTitre || '')}</p>
        ${m.multiplicateur > 1 ? `<div class="x2">Points ×${m.multiplicateur}</div>` : ''}
      </div>`;
    case 'compte': return `
      <div class="compte">
        <div class="q-meta">${labelManche()} · Question ${S.ii + 1}/${m.items.length}</div>
        ${badgeMode(it)}
        ${badgeDouble(it)}
        <h1 class="compte-q">${esc(it.question)}</h1>
        ${it.emoji ? `<div class="compte-hint">Regardez bien l'écran…</div>` : it.musique ? `<div class="compte-hint">🎧 Ouvrez grand les oreilles…</div>` : ''}
        <div class="compte-n" id="ccount">3</div>
      </div>`;
    case 'question': return `
      ${it.musique ? `<div class="interro">${'<span>?</span>'.repeat(12)}</div>` : ''}
      <div class="q mode-${it.mode}">
        <div class="q-top">
          <div class="q-meta">${labelManche()} · ${S.ii + 1}/${m.items.length}${it.double ? ' · <span class="mini-double">×2</span>' : ''}${S.champi && S.players[S.champi] ? ` · 🍄 ${esc(S.players[S.champi].name)} ×2` : ''}${S.encre && S.encre.mi === S.mi && S.players[S.encre.pid] ? ` · 🐙 encre de ${esc(S.players[S.encre.pid].name)}` : ''}</div>
          <div class="timer"><div class="timer-bar" id="tbar"></div><span id="ttxt">${S.T}</span></div>
          <div id="answered" class="pill">${it.mode === 'buzzer' ? '' : '0 réponse'}</div>
        </div>
        ${badgeMode(it, true)}
        <h2 class="q-text">${esc(it.question)}</h2>
        <div class="repondus" id="repondus"></div>
        <div class="q-media">${htmlMedia(it)}</div>
        ${htmlConsigne(it)}
      </div>`;
    case 'buzz': { const w = S.players[S.buzz.who] || {}; return `
      <div class="buzzscreen">
        <div class="buzz-label">BUZZ !</div>
        ${w.avatar ? `<img class="av av-xl" src="${w.avatar}" alt="">` : ''}
        <div class="buzz-name" style="--c:${w.color}">${esc(w.name)}</div>
        <div class="buzz-count" id="bcount">${CFG.tempsBuzz}</div>
        <p class="sub">Réponds à voix haute !</p>
      </div>`; }
    case 'validation':
      if (it.mode === 'merite') return `
      <div class="merite">
        <div class="q-meta">⭐ Question au mérite</div>
        <h2 class="q-text small">${esc(it.question)}</h2>
        ${it.emoji ? `<div class="emoji petit">${esc(it.emoji)}</div>` : ''}
        <div class="idees">${Object.entries(S.answers).map(([pid, a], i) => `<div class="idee ${a.etoiles ? 'star' : ''}" style="--c:${(S.players[pid] || {}).color};--i:${i}"><div class="idee-t">« ${esc(a.v)} »</div><div class="idee-n">— ${esc((S.players[pid] || {}).name)} ${a.etoiles ? '⭐'.repeat(a.etoiles) : ''}</div></div>`).join('') || '<p class="muted">Aucune réponse…</p>'}</div>
        <p class="sub">L'animateur distribue les étoiles…</p>
      </div>`;
      return `
      <div class="center"><div class="spinner big"></div><h2>L'animateur vérifie les réponses…</h2></div>`;
    case 'reveal': return htmlReveal(m, it);
    case 'scores': return `<div class="scores"><h1 class="scores-titre">Classement après la manche ${numManche()}</h1>${htmlBoard(true)}${htmlTrophees()}</div>`;
    case 'bonus': return htmlBonus();
    case 'regles': return htmlRegles();
    case 'pause': { const suiv = MANCHES[S.mi + 1]; return `
      <div class="pause">
        <div class="pause-e">☕</div>
        <h1 class="titre-jeu">Petite pause !</h1>
        <div class="pause-n" id="pcount">${fmtMinSec(S.pauseFin - Date.now())}</div>
        <p class="sub">On remplit les verres, on se dégourdit les jambes…${suiv ? ` Ensuite : <b>${esc(suiv.titre)}</b>` : ''}</p>
        <div class="pause-top">${classement().slice(0, 5).map((p, i) => `<div class="row" style="--c:${p.color};--i:${i}"><span class="rk">${i + 1}</span>${av(p)}<span class="nm">${esc(p.name)}</span><span class="sc">${p.score}</span></div>`).join('')}</div>
      </div>`; }
    case 'fin': return htmlPodium();
  }
  return '';
}
function effetImage(it) { return it.effet || (it.zoom ? 'zoom' : 'aucun'); }
// temps écoulé « utile » (gelé pendant un buzz)
function ecoule() { return S.phase === 'question' && S.deadline ? S.T * 1000 - (S.deadline - Date.now()) : S.phase === 'buzz' ? S.T * 1000 - S.remaining : 0; }
function dessinerPixel() {
  const c = $('#pixcanvas'); if (!c) return;
  const img = c._img; if (!img || !img.complete || !img.naturalWidth) return;
  const it = item(); if (!it) return;
  const k = Math.min(1, Math.max(0, ecoule() / (S.T * 1000 * 0.85)));
  const dep = it.pixelDepart || 8, fin = 260;
  const n = k >= 1 ? 0 : Math.max(dep, Math.round(dep * Math.pow(fin / dep, k)));
  if (c._n === n) return; c._n = n;
  const W = c.width, H = c.height, x = c.getContext('2d');
  x.imageSmoothingEnabled = false; x.clearRect(0, 0, W, H);
  if (!n) { x.imageSmoothingEnabled = true; x.drawImage(img, 0, 0, W, H); return; }
  const w = n, h = Math.max(1, Math.round(n * H / W));
  const t = c._tmp || (c._tmp = document.createElement('canvas')); t.width = w; t.height = h;
  const tx = t.getContext('2d'); tx.imageSmoothingEnabled = true; tx.drawImage(img, 0, 0, w, h);
  x.drawImage(t, 0, 0, w, h, 0, 0, W, H);
}
function htmlMedia(it) {
  if (it.image && effetImage(it) === 'pixel') return `<div class="zoomwrap pixwrap"><canvas id="pixcanvas" width="900" height="900"></canvas></div>`;
  if (it.image) {
    const el = ecoule() / 1000;
    const st = effetImage(it) === 'zoom' ? `transform-origin:${it.zoomX || '50%'} ${it.zoomY || '50%'};--z:${it.zoomDepart || 6};animation:dezoom ${S.T}s cubic-bezier(.2,.6,.3,1) forwards;animation-delay:-${el.toFixed(2)}s` : '';
    return `<div class="zoomwrap"><img src="${esc(mediaUrl(it.image))}" alt="" style="${st}"></div>`;
  }
  if (it.emoji) return `<div class="emoji">${esc(it.emoji)}</div>`;
  if (it.musique) return `<div class="eq">${'<span></span>'.repeat(14)}</div>`;
  return '';
}
function htmlChoix(it, rev) {
  return `<div class="choix n${it.choix.length}">${it.choix.map((c, i) => {
    const cls = rev ? (i === it.reponse ? 'bon' : 'faux') : '';
    const nb = rev && S.reveal.dist ? `<span class="nb">${S.reveal.dist[i]}</span>` : '';
    return `<div class="ch c${i} ${cls}"><span class="sh">${SHAPES[i]}</span><span class="lb">${esc(c)}</span>${nb}</div>`;
  }).join('')}</div>`;
}
function badgeMode(it, petit) {
  const B = { buzzer: ['<span class="ico-buzzer"><i></i></span>', 'BUZZER', 'Le premier qui buzze répond à voix haute'],
    ecrit: ['<span class="ico-emo">📝</span>', 'RÉPONSE ÉCRITE', 'Tapez votre réponse sur votre téléphone'],
    choix: ['<span class="ico-emo">🔘</span>', 'CHOIX MULTIPLE', 'Choisissez la bonne réponse'],
    estimation: ['<span class="ico-emo">🎯</span>', 'ESTIMATION', 'Le plus proche gagne'],
    merite: ['<span class="ico-emo">⭐</span>', 'AU MÉRITE', 'La réponse la plus drôle gagne'] }[it.mode];
  if (!B) return '';
  return `<div class="badge-mode bm-${it.mode}${petit ? ' bm-petit' : ''}">${B[0]}<span class="bm-txt"><b>${B[1]}</b>${petit ? '' : `<small>${B[2]}</small>`}</span></div>`;
}
function htmlConsigne(it) {
  if (it.mode === 'choix') return htmlChoix(it, false);
  if (it.mode === 'ecrit') return `<div class="consigne">✍️ ${it.musique ? 'Tapez l\'artiste ou le titre' : 'Tapez votre réponse'} sur votre téléphone</div>`;
  if (it.mode === 'estimation') return `<div class="consigne">🔢 Donnez votre estimation${it.unite ? ' (en ' + esc(it.unite) + ')' : ''}</div>`;
  if (it.mode === 'merite') return `<div class="consigne">💡 Lâchez-vous ! La réponse la plus drôle ou la plus créative gagne des ⭐</div>`;
  if (it.mode === 'buzzer') return `<div class="consigne buzzc">🔴 Buzzez dès que vous savez !</div>
    ${S.buzz.locked.length ? `<div class="locked">Éliminés : ${S.buzz.locked.map(pid => esc((S.players[pid] || {}).name)).join(', ')}</div>` : ''}`;
  return '';
}
function htmlReveal(m, it) {
  const R = S.reveal || { gains: {} };
  const gains = Object.entries(R.gains).filter(([, g]) => g > 0).sort((a, b) => b[1] - a[1]);
  let corps = '';
  if (it.mode === 'choix') corps = htmlChoix(it, true);
  else if (it.mode === 'estimation') corps = `<div class="bonne">🎯 ${esc(texteReponse(it))}</div>
      <div class="estims">${(R.estim || []).map((e, i) => `<div class="est ${i === 0 ? 'top' : ''}"><b>${esc(e.name)}</b> ${esc(e.v)}${it.unite ? ' ' + esc(it.unite) : ''}</div>`).join('')}</div>`;
  else if (it.mode === 'merite') { const g = Object.entries(S.answers).filter(([, a]) => a.etoiles).sort((a, b) => b[1].etoiles - a[1].etoiles); corps = g.length ? `<div class="idees">${g.map(([pid, a], i) => `<div class="idee star" style="--c:${(S.players[pid] || {}).color};--i:${i}"><div class="idee-t">« ${esc(a.v)} »</div><div class="idee-n">— ${esc((S.players[pid] || {}).name)} ${'⭐'.repeat(a.etoiles)}</div></div>`).join('')}</div>` : '<div class="sub">Pas d\'étoile cette fois…</div>'; }
  else corps = `<div class="bonne">✅ ${esc(texteReponse(it))}</div>
      ${it.mode === 'buzzer' ? (R.gagnant ? `<div class="sub">Bien joué ${esc((S.players[R.gagnant] || {}).name)} !</div>` : '<div class="sub">Personne n\'a trouvé…</div>') : ''}`;
  return `
    <div class="reveal">
      <div class="q-meta">${labelManche()} · ${S.ii + 1}/${m.items.length}</div>
      <h2 class="q-text small">${esc(it.question)}</h2>
      ${it.musique ? `<div class="track">🎵 <b>${esc(it.musique.artiste)}</b> — ${esc(it.musique.titre)}</div>` : it.musiqueReveal && it.musiqueReveal.artiste ? `<div class="track">🎵 <b>${esc(it.musiqueReveal.artiste)}</b> — ${esc(it.musiqueReveal.titre)}</div>` : ''}
      ${it.image ? `<div class="reveal-img"><img src="${esc(mediaUrl(it.image))}" alt=""></div>` : ''}
      ${corps}
      <div class="gains">${gains.map(([pid, g], i) => `<div class="gain" style="--c:${(S.players[pid] || {}).color};--i:${i}">${av(S.players[pid])}${esc((S.players[pid] || {}).name)} <b>+${g}</b></div>`).join('') || '<div class="muted">Aucun point sur cette question</div>'}</div>
    </div>`;
}
function htmlBoard(anim) {
  const c = classement();
  return `<div class="board">${c.map((p, i) => {
    const from = anim ? (S.prev[p.id] ?? 0) : p.score;
    const delta = p.score - (S.mancheStart[p.id] ?? 0);
    return `<div class="row ${i < 3 ? 'top' + (i + 1) : ''}" style="--c:${p.color};--i:${i}">
      <span class="rk">${i + 1}</span>${av(p)}<span class="nm">${esc(p.name)}${p.streak >= 3 ? ' 🔥' : ''}</span>
      ${anim && delta ? `<span class="delta">+${delta}</span>` : ''}
      <span class="sc" data-from="${from}" data-to="${p.score}">${anim ? from : p.score}</span></div>`;
  }).join('')}</div>`;
}
function htmlTrophees() {
  if (!S.trophees || !S.trophees.length) return '';
  return `<div class="trophees">${S.trophees.map((t, i) => `<div class="trophee" style="--i:${i}"><div class="tr-e">${t.e}</div><div><div class="tr-t">${esc(t.t)}</div><div class="tr-d">${esc(t.d)}</div></div></div>`).join('')}</div>`;
}
function htmlPodium() {
  const c = classement(), [a, b, d] = c;
  const plot = (p, n) => p ? `<div class="plot p${n}" style="--c:${p.color}">${av(p, 'av-l')}<div class="pn">${esc(p.name)}</div><div class="ps">${p.score} pts</div><div class="pb">${n}</div></div>` : '<div class="plot vide"></div>';
  return `<div class="fin">
    <h1 class="titre-jeu">🏆 Podium 🏆</h1>
    <div class="podium">${plot(b, 2)}${plot(a, 1)}${plot(d, 3)}</div>
    <div class="reste">${c.slice(3).map((p, i) => `<span>${i + 4}. ${esc(p.name)} — ${p.score}</span>`).join('')}</div>
    ${htmlTrophees()}
  </div>`;
}
function apresRenduHote() {
  const pc = $('#pixcanvas');
  if (pc) { const it = item(), img = new Image(); pc._img = img; img.onload = () => { const r = img.naturalHeight / img.naturalWidth; pc.height = Math.round(pc.width * r); pc._n = null; dessinerPixel(); }; img.src = mediaUrl(it.image); }
  document.querySelectorAll('.sc[data-from]').forEach(el => {
    const from = +el.dataset.from, to = +el.dataset.to; if (from === to) return;
    const t0 = performance.now(), D = 1600;
    (function f(t) { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); })(t0);
  });
  if (S.phase === 'reveal' && S.reveal && Object.values(S.reveal.gains).some(g => g > 0) && item().mode === 'buzzer') confetti(2500);
}

/* ---------- panneau de contrôle (sur le PC) & télécommande ---------- */
function htmlAdmin(v) {
  const it = v.item;
  const phaseNom = { lobby: 'Salle d\'attente', reprise: 'Pause', intro: 'Intro de manche', compte: 'Compte à rebours', regles: 'Manche 0 – Règles 📖', pause: 'Pause ☕', bonus: 'Bonus du dernier 🎰', question: 'Question en cours', buzz: 'BUZZ !', validation: 'Validation des réponses', reveal: 'Réponse', scores: 'Classement', fin: 'Fin de partie' }[v.phase] || v.phase;
  let h = `<div class="adm-head"><div><b>${esc(phaseNom)}</b>${v.manche ? ` · Manche ${v.manche.n} — ${v.ii >= 0 ? 'Q' + (v.ii + 1) + '/' + v.manche.total : 'intro'}` : ''}</div><div class="muted small">🎵 ${esc(v.spotify)} · 👥 ${v.nbOn}</div></div>`;
  if (v.phase === 'buzz') h += `<div class="adm-buzz"><div class="adm-buzzname">🔴 ${esc(v.buzz.name)}</div>
      <div class="adm-row"><button class="b-ok" data-cmd="juste">✅ Juste</button><button class="b-ko" data-cmd="faux">❌ Faux</button></div></div>`;
  if (v.next) h += `<button class="b-next" data-cmd="next">${esc(v.next)}</button>`;
  if (v.phase === 'regles') h += `<div class="adm-row adm-nav"><button data-cmd="precedente">⏮ Règle précédente</button></div>`;
  if (['intro', 'compte', 'question', 'buzz', 'validation', 'reveal', 'scores'].includes(v.phase)) {
    const dejaCompte = v.phase === 'reveal' || v.phase === 'scores';
    h += `<div class="adm-row adm-nav">
      <button data-cmd="precedente" ${dejaCompte || v.phase !== 'intro' ? 'data-confirm="Revenir à la question précédente ? Ses points seront annulés et elle sera rejouée."' : ''}>⏮ Précédente</button>
      ${v.phase !== 'intro' && v.phase !== 'scores' ? `<button data-cmd="relancer" ${v.phase === 'reveal' ? 'data-confirm="Relancer cette question ? Les points donnés seront annulés."' : ''}>🔄 Relancer</button>` : ''}
      ${v.phase !== 'scores' ? `<button data-cmd="passer" data-confirm="Passer cette question sans donner de points ?">⏭ Passer</button>` : ''}</div>`;
  }
  if (it) h += `<div class="adm-secret"><div class="muted small">Question</div><div>${esc(it.question)}</div>
      <div class="muted small">Réponse</div><div class="rep">${esc(it.reponse)}</div>${it.musique ? `<div class="muted small">🎵 ${esc(it.musique)}</div>` : ''}</div>`;
  h += `<div class="adm-row small-b"><button data-cmd="pause">⏸ Pause</button><button data-cmd="play">▶ Lecture</button><button data-cmd="replay">🔁 Rejouer</button><button data-cmd="voix">🤫 Voix</button><button data-cmd="classement">📊</button></div>`;
  h += `<button class="b-qr ${v.overlay === 'qr' ? 'on' : ''}" data-cmd="qr">${v.overlay === 'qr' ? '✖ Masquer le QR code' : '📱 Afficher le QR code à la télé'}</button>`;
  if (v.bonusHist && v.bonusHist.length) h += `<div class="adm-sec">🎰 Bonus déjà tirés</div><div class="muted small">${v.bonusHist.map(esc).join('<br>')}</div>`;
  if (v.locked && v.locked.length) h += `<div class="muted small">Éliminés au buzzer : ${v.locked.map(esc).join(', ')}</div>`;
  if (v.answers.length && (v.phase === 'question' || v.phase === 'validation' || v.phase === 'reveal')) {
    const merite = it && it.mode === 'merite';
    h += `<div class="adm-sec">Réponses (${v.nbRep}/${v.nbOn})${v.phase === 'validation' ? (merite ? ' — donne des ⭐ aux meilleures' : ' — touche pour corriger') : ''}</div><div class="adm-list">`;
    for (const a of v.answers) {
      const etat = merite ? (a.etoiles ? 'ok' : '') : a.ok === undefined ? '' : a.ok ? 'ok' : 'ko';
      const valid = v.phase === 'validation' && !merite;
      h += `<div class="adm-ans ${etat}" ${valid ? `data-cmd="toggle" data-arg="${esc(a.pid)}"` : ''}><b>${esc(a.name)}</b><span>${esc(a.v)}</span><span class="muted small">${a.s}s</span>${valid ? `<span class="tg">${a.ok ? '✅' : '❌'}</span>` : ''}`
        + (merite && v.phase === 'validation' ? `<span class="adm-stars">${a.etoiles ? `<button data-cmd="etoilemoins" data-arg="${esc(a.pid)}">−</button>${'⭐'.repeat(a.etoiles)}` : ''}<button class="b-star" data-cmd="etoile" data-arg="${esc(a.pid)}">⭐</button></span>` : (!merite && v.phase === 'reveal' ? `<button class="b-star" data-cmd="etoile" data-arg="${esc(a.pid)}" title="Point mérite">⭐</button>` : '')) + `</div>`;
    }
    h += '</div>';
  }
  h += `<div class="adm-sec">Joueurs</div><div class="adm-list">${v.players.map(p => `<div class="adm-pl ${p.on ? '' : 'off'}"><span class="dot" style="background:${p.color}"></span><b>${esc(p.name)}</b><span class="sc2">${p.score}</span>
      <button class="b-star" data-cmd="etoile" data-arg="${esc(p.id)}" title="Point mérite">⭐</button><button data-cmd="pts" data-arg="${esc(p.id)}:100">+100</button><button data-cmd="pts" data-arg="${esc(p.id)}:-100">−100</button></div>`).join('') || '<div class="muted">Aucun joueur</div>'}</div>`;
  h += `<details class="adm-salon"><summary>👥 Gestion du salon (renommer, exclure, bannir…)</summary>${htmlSalon(v)}</details>`;
  h += `<div class="adm-sec">Aller à une manche</div><div class="adm-manches">${v.manches.map((t, i) => `<button data-cmd="goto" data-arg="${i}" data-confirm="Aller à la manche ${i + 1} ?">${i + 1}. ${esc(t)}</button>`).join('')}</div>`;
  if (!['lobby', 'reprise', 'fin'].includes(v.phase)) h += `<div class="adm-row small-b"><button class="b-fin" data-cmd="terminer" data-confirm="Terminer la partie maintenant et afficher le podium ?">🏁 Terminer la partie (podium)</button></div>`;
  if (v.phase === 'fin') h += `<div class="adm-row small-b"><button data-cmd="reset" data-arg="" data-confirm="Revenir à l'accueil et retirer tous les joueurs ?">🏠 Retour à l'accueil (vider le salon)</button></div>`;
  h += `<div class="adm-row small-b"><button data-cmd="test">${v.test ? '🧪 Quitter le mode test' : '🧪 Mode test (robots)'}</button></div>`;
  h += `<div class="adm-row small-b"><button data-cmd="reset" data-arg="garder" data-confirm="Remettre les scores à zéro (on garde les joueurs) ?">♻️ Rejouer (scores à 0)</button><button data-cmd="reset" data-arg="" data-confirm="Tout effacer, joueurs compris ?">🗑️ Tout effacer</button></div>`;
  return h;
}
function htmlSalon(v) {
  return `<div class="salon-list">${v.players.map(p => `<div class="salon-pl ${p.on ? '' : 'off'}">
      ${p.avatar ? `<img class="av" src="${p.avatar}" alt="">` : `<span class="dot" style="background:${p.color}"></span>`}<b>${esc(p.name)}</b>
      <span class="muted small">${p.bot ? '🤖 robot' : p.on ? '🟢 connecté' : '⚪ déconnecté'} · ${p.score} pts</span>
      <span class="salon-act"><button data-cmd="renommer" data-arg="${esc(p.id)}" data-prompt="Nouveau nom pour ${esc(p.name)} :" data-def="${esc(p.name)}">✏️ Renommer</button>
      <button data-cmd="kick" data-arg="${esc(p.id)}" data-confirm="Exclure ${esc(p.name)} ? (il pourra revenir en rescannant le QR code)">✕ Exclure</button>
      <button class="b-ban" data-cmd="ban" data-arg="${esc(p.id)}" data-confirm="Bannir ${esc(p.name)} ? Son téléphone ne pourra plus rejoindre ce salon.">🚫 Bannir</button></span></div>`).join('') || '<p class="muted">Aucun joueur dans le salon.</p>'}</div>
    <div class="adm-row small-b">
      <button data-cmd="reset" data-arg="garder" data-confirm="Remettre tous les scores à zéro (on garde les joueurs) ?">♻️ Scores à 0</button>
      <button data-cmd="vider" data-confirm="Retirer tous les joueurs du salon ? (même QR code, ils pourront revenir)">🧹 Vider le salon</button>
      <button data-cmd="nouveausalon" data-confirm="Créer un nouveau salon ? Nouveau QR code : tout le monde devra rescanner, scores remis à zéro.">🔁 Nouveau QR code</button>
      ${v.nbBannis ? `<button data-cmd="debannir" data-confirm="Autoriser à nouveau les ${v.nbBannis} téléphone(s) banni(s) ?">✅ Débannir (${v.nbBannis})</button>` : ''}
    </div>`;
}
function ouvrirSalon() {
  ouvrirOverlay(`<h2>👥 Gestion du salon</h2><div id="salon-box"></div>`);
  const box = $('#salon-box'); brancherAdmin(box, commande); majSalon();
}
function majSalon() { const box = $('#salon-box'); if (box) box.innerHTML = htmlSalon(vueAdmin()); }
function brancherAdmin(el, envoyer) {
  el.onclick = e => {
    const b = e.target.closest('[data-cmd]'); if (!b) return;
    if (b.dataset.confirm && !confirm(b.dataset.confirm)) return;
    if (b.dataset.prompt) { const r = prompt(b.dataset.prompt, b.dataset.def || ''); if (r == null || !r.trim()) return; envoyer(b.dataset.cmd, b.dataset.arg + ':' + r.trim()); return; }
    envoyer(b.dataset.cmd, b.dataset.arg);
  };
}
function renderPanneau() {
  let p = $('#panneau');
  document.body.classList.toggle('panneau-ouvert', panelOpen);
  if (!panelOpen) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('div'); p.id = 'panneau'; p.className = 'panneau'; document.body.appendChild(p); brancherAdmin(p, commande); }
  p.innerHTML = `<button class="fermer" data-h="panel">✕</button>` + htmlAdmin(vueAdmin());
}

function ouvrirOverlay(html) { const o = $('#overlay'); o.innerHTML = `<div class="ovl-box"><button class="fermer" data-h="close">✕</button>${html}</div>`; o.classList.remove('hidden'); }
function fermerOverlay() { const o = $('#overlay'); o.classList.add('hidden'); o.innerHTML = ''; }

async function ouvrirPrep() {
  const L = [];
  const ok = m => m && (m.artiste || m.lien || m.fichier);
  MANCHES.forEach((m, mi) => m.items.forEach((it, ii) => {
    if (ok(it.musique)) L.push({ lab: labelManche(mi) + ' · Q' + (ii + 1), m: it.musique });
    if (ok(it.musiqueReveal)) L.push({ lab: labelManche(mi) + ' · Q' + (ii + 1) + ' (révélation)', m: it.musiqueReveal });
  }));
  if (ok(CFG.musiqueClassement)) L.push({ lab: '🏆 Classement', m: CFG.musiqueClassement });
  if (ok(CFG.musiqueBonus)) L.push({ lab: '🎰 Bonus', m: CFG.musiqueBonus });
  if (ok(CFG.musiqueFin)) L.push({ lab: '🏆 Podium final', m: CFG.musiqueFin });
  ouvrirOverlay(`<h2>🎧 Vérification des musiques (${L.length})</h2>
    <p class="muted">Vérifie que chaque morceau est le bon et écoute le départ de l'extrait. Si la version est mauvaise, ajoute <code>lien: "…"</code> dans contenu.js.</p>
    <div class="prep">${L.map((x, k) => `<div class="prep-row"><span class="muted">${esc(x.lab)}</span>
      <span><b>${esc(x.m.artiste)}</b> – ${esc(x.m.titre)} <span class="muted">@ ${esc(x.m.debut || '0:00')}</span></span>
      <span id="pr${k}" class="muted">…</span>
      <button data-h="ecoute" data-k="${k}">▶ 8 s</button></div>`).join('') || '<p>Aucune musique dans contenu.js</p>'}</div>
    <div class="adm-row"><button data-h="stop">⏹ Stop</button><button data-h="devices">🔈 Choisir la sortie Spotify</button></div><div id="devs"></div>`);
  window._prep = L;
  for (let k = 0; k < L.length; k++) {
    const el = $('#pr' + k); if (!el) return;
    if (L[k].m.fichier) { el.textContent = '📁 ' + L[k].m.fichier; continue; }
    if (!SP.connecte()) { el.textContent = 'Spotify non connecté'; continue; }
    try { const r = await SP.resolve(L[k].m); el.innerHTML = r ? `✅ ${esc(r.artiste || '')} – ${esc(r.nom || '')}${r.album ? ` <span class="muted">(${esc(r.album)})</span>` : ''}` : '❌ introuvable'; }
    catch (e) { el.textContent = '⚠️ ' + e.message; }
  }
}
async function choisirSortie() {
  const box = $('#devs'); if (!box) return;
  try {
    const ds = await SP.devices();
    box.innerHTML = `<p class="muted">Sorties disponibles (ouvre l'appli Spotify sur le PC si tu veux l'utiliser) :</p>` +
      `<button data-h="dev" data-id="">🌐 Ce navigateur${SP.sdkDevice ? '' : ' (pas prêt)'}${!SP.deviceId ? ' ✔' : ''}</button>` +
      ds.filter(d => d.id !== SP.sdkDevice).map(d => `<button data-h="dev" data-id="${esc(d.id)}">${esc(d.name)} (${esc(d.type)})${SP.deviceId === d.id ? ' ✔' : ''}</button>`).join('');
  } catch (e) { box.textContent = '⚠️ ' + e.message; }
}

function actionHote(b) {
  const h = b.dataset.h; SFX.init(); SP.activate();
  if (h === 'edit') { if (!['lobby', 'reprise', 'fin'].includes(S.phase)) toast('Termine la partie avant de modifier le jeu'); else window.ouvrirEditeur && ouvrirEditeur(); }
  else if (h === 'panel') { panelOpen = !panelOpen; renderPanneau(); }
  else if (h === 'spotify') { SP.connecte() ? (confirm('Se déconnecter de Spotify ?') && (SP.logout(), lastHostKey = '', renderHote())) : SP.login(); }
  else if (h === 'prep') ouvrirPrep();
  else if (h === 'close') fermerOverlay();
  else if (h === 'stop') MUSIC.stop();
  else if (h === 'ecoute') { const x = window._prep[+b.dataset.k]; MUSIC.start(Object.assign({}, x.m, { duree: 8 })); }
  else if (h === 'devices') choisirSortie();
  else if (h === 'dev') { SP.deviceId = b.dataset.id || null; LS.set('quizSpDevice', SP.deviceId); toast('Sortie choisie'); choisirSortie(); }
  else if (h === 'voix') { VOIX.pick(); VOIX.speak(CFG.accueil || 'Bonsoir et bienvenue !', null, null, true); toast('Voix : ' + (VOIX.voice ? VOIX.voice.name : 'par défaut') + ' — ' + VOIX.liste().length + ' voix françaises dispo', 6000); }
  else if (h === 'admin') {
    const url = baseUrl() + '?a=' + hostId + extraParams();
    ouvrirOverlay(`<h2>📱 Télécommande admin</h2><div class="qr qr-s">${qrSvg(url)}</div><p class="url">${esc(url)}</p>${['lobby', 'reprise', 'fin'].includes(S.phase) ? `<p>Code admin : <b>${esc(CFG.codeAdmin)}</b></p>` : '<p class="muted">Code admin : celui que tu connais (caché pendant la partie, les invités voient la télé)</p>'}<p class="muted">Raccourcis clavier sur le PC : Espace = suivant · J = juste · F = faux · R = relancer · ← précédente · → passer · P = panneau · C = classement · Q = QR code</p>`);
  }
  else if (h === 'salon') ouvrirSalon();
  else if (h === 'test') { if (S.test || joueurs().length === 0 || confirm('Ajouter 3 robots à la partie pour tester ?')) modeTest(!S.test); }
  else if (h === 'start') { $('#start') && $('#start').remove(); pleinEcran(true); }
}

function initHote() {
  const saved = LS.get('quizState', null);
  S = etatInitial();
  if (saved && saved.players && Object.keys(saved.players).length) {
    S.players = saved.players; for (const p of joueurs()) p.on = false;
    S.mancheStart = saved.mancheStart || {}; S.stats = saved.stats || {}; S.test = !!saved.test; S.bannis = saved.bannis || []; S.bonusHist = saved.bonusHist || []; if (saved.poulpeManche !== undefined && saved.poulpeManche !== null) S.poulpeManche = saved.poulpeManche;
    for (const p of joueurs()) if (p.bot) p.on = true;
    if (saved.phase && saved.phase !== 'lobby' && saved.phase !== 'fin' && saved.mi >= 0) { S.phase = 'reprise'; S.mi = saved.mi; S.ii = saved.ii; }
  }
  setTheme('fete');
  document.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) actionHote(b); });
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,select') || $('#editeur')) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter') { e.preventDefault(); commande('next'); }
    else if (k === 'j') commande('juste');
    else if (k === 'r') commande('relancer');
    else if (k === 'arrowleft') commande('precedente');
    else if (k === 'arrowright') commande('passer');
    else if (k === 'f') commande('faux');
    else if (k === 'p') { panelOpen = !panelOpen; renderPanneau(); }
    else if (k === 'c') commande('classement');
    else if (k === 'q') commande('qr');
    else if (k === 'escape') fermerOverlay();
  });
  // écran d'accueil : un clic est nécessaire pour autoriser le son et la voix
  const st = document.createElement('div'); st.id = 'start'; st.className = 'start';
  st.innerHTML = `<div><h1 class="titre-jeu">${esc(CFG.titre)}</h1><button data-h="start" class="b-next">🔊 Ouvrir le studio</button><p class="muted">Écran principal — à afficher sur la télé</p></div>`;
  document.body.appendChild(st);
  chargerMedias().then(() => { lastHostKey = ''; renderHote(); });
  SP.handleRedirect().then(() => { if (SP.connecte()) SP.initPlayer(); lastHostKey = ''; renderHote(); });
  demarrerPeer();
  renderHote();
  boutonPleinEcran();
  setInterval(boucleHote, 100);
  window.addEventListener('beforeunload', e => { if (S.phase !== 'lobby' && S.phase !== 'fin') { e.preventDefault(); e.returnValue = ''; } });
}

/* =====================================================================
   CLIENTS — joueur & admin
   ===================================================================== */
let C = { conn: null, V: null, key: '', deadline: 0, total: 1, answered: false, code: '' };
function connecterClient(cible, onOpen, onData) {
  let enCours = false;
  const ouvrir = () => {
    if (!peer || peer.destroyed || peer.disconnected || !peer.open) return;
    if (C.conn && C.conn.open) return;
    if (enCours) return; enCours = true;
    setStatut('Connexion à la partie…');
    const conn = peer.connect(cible, { reliable: true });
    C.conn = conn;
    let ok = false;
    const t = setTimeout(() => { enCours = false; if (!ok) { try { conn.close(); } catch (e) { } ouvrir(); } }, 8000);
    conn.on('open', () => { ok = true; enCours = false; clearTimeout(t); setStatut(''); onOpen(); });
    conn.on('data', d => { try { onData(d); } catch (e) { console.error(e); } });
    conn.on('close', () => { if (C.conn === conn) { C.conn = null; setStatut('Connexion perdue, reconnexion…'); setTimeout(ouvrir, 1500); } });
    conn.on('error', () => { });
  };
  const creerPeer = () => {
    try { if (peer) peer.destroy(); } catch (e) { }
    peer = new Peer(undefined, peerOpts());
    peer.on('open', () => { C.conn = null; ouvrir(); });
    peer.on('disconnected', () => setTimeout(() => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) { } }, 1000));
    peer.on('error', e => {
      if (e.type === 'peer-unavailable') setStatut('Partie introuvable — l\'écran principal est-il ouvert ?');
      else setStatut('Problème réseau, nouvelle tentative…');
    });
    peer.on('close', () => { });
  };
  // le téléphone revient au premier plan / retrouve le réseau : on vérifie tout de suite
  const reprendre = () => {
    if (!peer || peer.destroyed) return creerPeer();
    if (peer.disconnected) { try { peer.reconnect(); } catch (e) { creerPeer(); } return; }
    if (!C.conn || !C.conn.open) ouvrir();
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { reprendre(); gardeEcran(); } });
  window.addEventListener('online', reprendre);
  window.addEventListener('pageshow', reprendre);
  setInterval(reprendre, 5000);
  creerPeer();
}
// empêche l'écran de se mettre en veille pendant la partie (Android/Chrome)
let verrouEcran = null;
async function gardeEcran() { try { if ('wakeLock' in navigator && !document.hidden && (!verrouEcran || verrouEcran.released)) verrouEcran = await navigator.wakeLock.request('screen'); } catch (e) { } }
// filet de sécurité : une erreur d'affichage ne doit jamais bloquer le téléphone
window.addEventListener('error', () => { if (ROLE !== 'hote') { try { C.key = ''; setTimeout(() => ROLE === 'joueur' ? renderJoueur(true) : null, 300); } catch (e) { } } });
function setStatut(t) {
  let s = $('#statut');
  if (!s) { s = document.createElement('div'); s.id = 'statut'; s.className = 'statut'; document.body.appendChild(s); }
  s.textContent = t; s.style.display = t ? 'block' : 'none';
}
function envoyer(o) { try { C.conn && C.conn.open && C.conn.send(o); } catch (e) { } }

/* ---------- joueur ---------- */
let pid = LS.get('quizPid', null); if (!pid) { pid = rid(10); LS.set('quizPid', pid); }
let monNom = LS.get('quizNom', '');
let monAvatar = LS.get('quizAvatar', '');
let rejoint = ROLE === 'joueur' && LS.get('quizRejoint', null) === params.get('j') && !!monNom;

function initJoueur() {
  if (/\bGSA\/|; wv\)|FBAN|FBAV|Instagram/.test(navigator.userAgent)) setTimeout(() => toast('💡 Conseil : ouvre ce lien dans Chrome (menu ⋮ › Ouvrir dans le navigateur) pour éviter les déconnexions', 9000), 1500);
  document.body.classList.add('phone');
  setTheme('fete');
  renderJoueur();
  connecterClient(params.get('j'), () => { if (monNom && rejoint) envoyer({ t: 'join', pid, name: monNom, avatar: monAvatar || undefined }); renderJoueur(); }, d => {
    if (d.t === 'state') {
      C.V = d; C.answered = d.me && d.me.answered; if (d.titre) document.title = d.titre;
      if (d.remaining != null) { C.deadline = Date.now() + d.remaining; C.total = d.total; } else C.deadline = 0;
      if (d.buzz) C.buzzUntil = Date.now() + d.buzz.remaining;
      if (d.etoile && d.etoile.id !== C.etoileId) { C.etoileId = d.etoile.id; if (d.etoile.me) { toast(`⭐ Point mérite ! +${d.etoile.pts}`, 4000); vibrate([100, 50, 100, 50, 200]); confetti(2000); } else toast(`⭐ ${d.etoile.name} reçoit un point mérite !`); }
      renderJoueur();
    } else if (d.t === 'info') { C.titre = d.titre; document.title = d.titre; renderJoueur(true);
    } else if (d.t === 'banni') { rejoint = false; LS.del('quizRejoint'); C.V = null; C.banni = true; $('#app').innerHTML = `<div class="ph-center"><div class="ph-big">🚫</div><h2>Tu as été exclu de la partie</h2><p class="muted">Demande à l'animateur si c'est une erreur.</p></div>`;
    } else if (d.t === 'kicked') { rejoint = false; LS.del('quizRejoint'); C.V = null; renderJoueur(true); toast('Tu as été retiré de la partie'); }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-j]'); if (!b) return;
    const a = b.dataset.j;
    if (a === 'join') {
      const n = ($('#nom').value || '').trim(); if (!n) { $('#nom').focus(); return; }
      monNom = n.slice(0, 16); LS.set('quizNom', monNom); rejoint = true; LS.set('quizRejoint', params.get('j')); gardeEcran();
      envoyer({ t: 'join', pid, name: monNom, avatar: monAvatar || undefined }); vibrate(30); pleinEcran(true); renderJoueur(true);
      if (!(C.conn && C.conn.open)) setStatut('Connexion à la partie… tu seras ajouté automatiquement');
    } else if (a === 'choix') { if (C.answered) return; C.answered = true; envoyer({ t: 'answer', v: +b.dataset.v }); vibrate(40); renderJoueur(true); }
    else if (a === 'texte') {
      const v = ($('#rep').value || '').trim(); if (!v || C.answered) return;
      C.answered = true; envoyer({ t: 'answer', v }); vibrate(40); renderJoueur(true);
    } else if (a === 'photo-suppr') { monAvatar = ''; LS.del('quizAvatar'); if (rejoint) envoyer({ t: 'avatar', avatar: '' }); renderJoueur(true);
    } else if (a === 'tirer') { envoyer({ t: 'tirer' }); vibrate([100, 50, 100]); b.disabled = true; b.textContent = '…';
    } else if (a === 'buzz') { envoyer({ t: 'buzz' }); vibrate([60, 30, 60]); b.classList.add('pressed'); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = $('[data-j="texte"]') || $('[data-j="join"]'); if (b) b.click(); } });
  document.addEventListener('change', e => { if (e.target.id === 'photo' && e.target.files && e.target.files[0]) ouvrirRecadrage(e.target.files[0]); });
  setInterval(() => {
    const bar = $('#tbar');
    if (bar && C.deadline) bar.style.width = Math.max(0, (C.deadline - Date.now()) / C.total * 100) + '%';
    const bc = $('#bcount');
    if (bc && C.buzzUntil) { const s = Math.ceil((C.buzzUntil - Date.now()) / 1000); bc.textContent = s > 0 ? s : '⏰'; }
  }, 150);
}
function cleJoueur(V) {
  if (!rejoint || !V || !V.me) return 'join' + rejoint;
  return [V.phase, V.regle || '', V.bonus ? V.bonus.etat : '', V.item && V.item.k, C.answered, V.me.locked, V.buzz && V.buzz.name, V.phase === 'lobby' ? V.nb : '', V.phase === 'scores' || V.phase === 'reveal' ? V.me.score : ''].join('|');
}
function renderJoueur(force) {
  const V = C.V;
  if (V) setTheme(V.theme);
  const k = cleJoueur(V);
  if (!force && k === C.key) return;
  const avant = C.key; C.key = k;
  const saisi = $('#nom') ? $('#nom').value : null, saisiRep = $('#rep') ? $('#rep').value : null;
  $('#app').innerHTML = htmlJoueur(V);
  if (saisi && $('#nom')) $('#nom').value = saisi;
  if (saisiRep && $('#rep')) $('#rep').value = saisiRep;
  if (V && V.phase === 'reveal' && V.reveal && avant !== k) { if (V.reveal.gain > 0) vibrate([80, 40, 80]); else if (V.reveal.participe) vibrate(300); }
  if (V && V.phase === 'buzz' && V.buzz && V.buzz.me && avant !== k) vibrate([200, 80, 200]);
  if (V && V.phase === 'fin' && avant !== k && V.me && V.me.rank === 1) confetti(5000);
  const inp = $('#rep') || (!rejoint && $('#nom')); if (inp && !inp.value) setTimeout(() => inp.focus(), 50);
}
/* ---------- photo du joueur : prise, recadrage dans un rond ---------- */
function blocPhoto(grand) {
  return `<div class="ph-photo">
    <label class="ph-photo-rond ${grand ? 'grand' : ''}">${monAvatar ? `<img src="${monAvatar}" alt="">` : '<span>📸</span>'}<input type="file" id="photo" accept="image/*" hidden></label>
    <div class="ph-photo-txt">${monAvatar ? 'Touche le rond pour changer ta photo' : 'Ajoute ta tête (facultatif)'}${monAvatar ? ' · <button class="lien" data-j="photo-suppr">retirer</button>' : ''}</div></div>`;
}
function ouvrirRecadrage(fichier) {
  const url = URL.createObjectURL(fichier), o = $('#overlay');
  o.innerHTML = `<div class="crop"><h2>Recentre ta tête</h2><div class="crop-vue" id="cropvue"><img id="cropimg" src="${url}" alt="" draggable="false"></div>
    <label class="crop-zoom">🔍 <input type="range" id="cropzoom" min="1" max="4" step="0.01" value="1"></label>
    <p class="muted">Fais glisser la photo avec le doigt</p>
    <div class="crop-btns"><button class="b-next" id="cropok">Valider</button><button class="crop-annuler" id="cropko">Annuler</button></div></div>`;
  o.classList.remove('hidden');
  const img = $('#cropimg'), vue = $('#cropvue'), zoom = $('#cropzoom');
  let z = 1, dx = 0, dy = 0, base = 1;
  const appliquer = () => { img.style.transform = `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(${base * z})`; };
  img.onload = () => { const V = vue.clientWidth; base = V / Math.min(img.naturalWidth, img.naturalHeight); img.style.width = img.naturalWidth + 'px'; img.style.height = img.naturalHeight + 'px'; appliquer(); };
  zoom.oninput = () => { z = +zoom.value; appliquer(); };
  let drag = null;
  vue.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, dx, dy }; vue.setPointerCapture(e.pointerId); };
  vue.onpointermove = e => { if (!drag) return; dx = drag.dx + e.clientX - drag.x; dy = drag.dy + e.clientY - drag.y; appliquer(); };
  vue.onpointerup = vue.onpointercancel = () => { drag = null; };
  const fermer = () => { o.classList.add('hidden'); o.innerHTML = ''; URL.revokeObjectURL(url); const f = $('#photo'); if (f) f.value = ''; };
  $('#cropko').onclick = fermer;
  $('#cropok').onclick = () => {
    const V = vue.clientWidth, T = 160, c = document.createElement('canvas'); c.width = c.height = T;
    const x = c.getContext('2d'), k = T / V, s = base * z * k;
    x.fillStyle = '#fff'; x.fillRect(0, 0, T, T);
    x.drawImage(img, T / 2 + dx * k - img.naturalWidth * s / 2, T / 2 + dy * k - img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s);
    monAvatar = c.toDataURL('image/jpeg', 0.82); LS.set('quizAvatar', monAvatar);
    if (rejoint) envoyer({ t: 'avatar', avatar: monAvatar });
    fermer(); vibrate(30); renderJoueur(true);
  };
}
function enTete(V) { return V && V.me ? `<div class="ph-top">${monAvatar ? `<img class="av" src="${monAvatar}" alt="">` : `<span class="dot" style="background:${V.me.color}"></span>`}<b>${esc(V.me.name)}</b><span class="ph-sc">${V.me.score} pts</span></div>` : ''; }
function htmlJoueur(V) {
  if (!rejoint || !V || !V.me) return `
    <div class="ph-join">
      <div class="ph-logo">🎤</div>
      <h1 class="titre-jeu">${esc(V ? V.titre : (C.titre || ''))}</h1>
      ${blocPhoto(false)}
      <input id="nom" maxlength="16" placeholder="Ton prénom" value="${esc(monNom)}" autocomplete="off">
      <button class="b-next" data-j="join">C'est parti !</button>
    </div>`;
  const me = V.me, it = V.item, top = enTete(V);
  const timer = `<div class="timer ph-timer"><div class="timer-bar" id="tbar"></div></div>`;
  switch (V.phase) {
    case 'lobby': case 'reprise': return `${top}<div class="ph-center">${blocPhoto(true)}<h2>Tu es dans la partie !</h2><p class="muted">${V.nb} joueur${V.nb > 1 ? 's' : ''} connecté${V.nb > 1 ? 's' : ''}</p><p>Regarde la télé, ça va commencer…</p></div>`;
    case 'compte': return `${top}<div class="ph-center">${it.double ? '<div class="badge-double">⚡ ×2</div>' : ''}<div class="ph-num">Prépare-toi !</div><h2>${esc(it.question)}</h2><div class="ph-bigrank">⏳</div></div>`;
    case 'intro': return `${top}<div class="ph-center"><div class="ph-num">${V.manche.entr ? 'Entraînement (0 point)' : 'Manche ' + V.manche.n}</div><h2>${esc(V.manche.titre)}</h2><p>${esc(V.manche.sousTitre)}</p>${V.manche.x > 1 ? `<div class="x2">Points ×${V.manche.x}</div>` : ''}</div>`;
    case 'question':
      if (it.mode === 'buzzer') {
        if (me.locked) return `${top}<div class="ph-center"><div class="ph-big">🚫</div><h2>Éliminé pour ce morceau</h2><p class="muted">Attends le suivant !</p></div>`;
        return `${top}${timer}<div class="ph-center">${badgeMode(it, true)}<button class="buzzer" data-j="buzz">BUZZ</button><p class="muted">${esc(it.question)}</p></div>`;
      }
      if (C.answered) return `${top}${timer}<div class="ph-center"><div class="ph-big spin">⏳</div><h2>Réponse envoyée !</h2><p class="muted">On attend les autres…</p></div>`;
      if (it.mode === 'choix') {
        // poulpe : deux réponses tachées d'encre pendant quelques secondes
        let taches = [];
        if (V.encre) { let h = 0; for (const ch of it.k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const idx = it.choix.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; } taches = idx.slice(0, 2); }
        return `${top}${timer}${V.encre ? '<p class="ph-encre">🐙 Jet d\'encre !</p>' : ''}<p class="ph-q">${esc(it.question)}</p><div class="ph-choix n${it.choix.length}">${it.choix.map((c, i) => `<button class="ch c${i}" data-j="choix" data-v="${i}"><span class="sh">${SHAPES[i]}</span><span class="lb">${esc(c)}</span>${taches.includes(i) ? '<span class="tache"></span>' : ''}</button>`).join('')}</div>`;
      }
      return `${top}${timer}<div class="ph-center">${badgeMode(it, true)}<p class="ph-q">${esc(it.question)}</p>
        ${it.mode === 'merite' ? `<textarea id="rep" rows="3" maxlength="140" placeholder="Ta réponse la plus créative 😏"></textarea>` : `<input id="rep" ${it.mode === 'estimation' ? 'inputmode="decimal" type="text" placeholder="Ton estimation' + (it.unite ? ' (' + esc(it.unite) + ')' : '') + '"' : `placeholder="${it.musique ? 'Artiste ou titre' : 'Ta réponse'}"`} autocomplete="off" maxlength="80">`}
        <button class="b-next" data-j="texte">Envoyer</button></div>`;
    case 'buzz':
      if (V.buzz.me) return `<div class="ph-center ph-alerte"><div class="ph-num">À TOI !</div><h1>Réponds à voix haute</h1><div class="buzz-count" id="bcount">5</div></div>`;
      return `${top}<div class="ph-center"><div class="ph-big">🔴</div><h2>${esc(V.buzz.name)} a buzzé !</h2></div>`;
    case 'validation': return `${top}<div class="ph-center"><div class="spinner"></div><h2>${it && it.mode === 'merite' ? 'L\'animateur distribue les étoiles ⭐' : 'Vérification en cours…'}</h2></div>`;
    case 'reveal': {
      const r = V.reveal, bon = r.gain > 0;
      return `<div class="ph-center ph-res ${bon ? 'bon' : (r.participe ? 'rate' : 'neutre')}">
        <div class="ph-big pop">${bon ? (me.streak >= 3 ? '🔥' : '🎉') : (r.participe ? '😬' : '👀')}</div>
        <h1>${bon ? 'Bravo !' : r.participe ? 'Raté…' : 'Réponse'}</h1>
        ${r.gain ? `<div class="ph-gain">${r.gain > 0 ? '+' : ''}${r.gain}</div>` : ''}
        <p class="ph-rep">${esc(r.reponse)}</p>${r.musique && r.musique !== r.reponse ? `<p class="muted">🎵 ${esc(r.musique)}</p>` : ''}
        ${bon && me.streak >= 2 ? `<p>Série de ${me.streak} bonnes réponses !</p>` : ''}
        <p class="ph-rank">${me.rank}<sup>${me.rank === 1 ? 'er' : 'e'}</sup> · ${me.score} pts</p></div>`;
    }
    case 'regles': return `${top}<div class="ph-center"><div class="ph-big">📖</div><div class="ph-num">Règles du jeu</div><h2>${esc(V.regle || '')}</h2><p class="muted">Regarde la télé !</p></div>`;
    case 'bonus': {
      const b = V.bonus || {};
      if (b.etat === 'fini' && b.res) return `${top}<div class="ph-center"><div class="ph-big pop">${b.res.e}</div><h1>${esc(b.res.nom)} !</h1><p>${b.me ? esc(b.res.desc) : esc(b.name) + ' a obtenu : ' + esc(b.res.desc)}</p>${b.delta ? `<div class="ph-gain">${b.delta > 0 ? '+' : ''}${b.delta}</div>` : ''}</div>`;
      if (b.me && b.etat === 'attente') return `${top}<div class="ph-center"><div class="ph-num">Tu es dernier…</div><h2>mais tu as droit au bonus !</h2><button class="buzzer levier" data-j="tirer">🎰<br>LANCER</button></div>`;
      return `${top}<div class="ph-center"><div class="ph-big spin">🎰</div><h2>${b.me ? 'La machine tourne…' : esc(b.name) + ' tente sa chance…'}</h2><p class="muted">Regarde la télé !</p></div>`;
    }
    case 'pause': return `${top}<div class="ph-center"><div class="ph-big">☕</div><h1>Pause !</h1><div class="ph-bigrank">${me.rank}<sup>${me.rank === 1 ? 'er' : 'e'}</sup></div><p>${me.score} points</p><p class="muted">Garde ton téléphone à portée, on reprend bientôt.</p></div>`;
    case 'scores': return `${top}<div class="ph-center"><div class="ph-num">Classement</div><div class="ph-bigrank">${me.rank}<sup>${me.rank === 1 ? 'er' : 'e'}</sup></div><p>${me.score} points</p><p class="muted">Regarde la télé !</p></div>`;
    case 'fin': return `<div class="ph-center"><div class="ph-big">${me.rank === 1 ? '🏆' : me.rank <= 3 ? '🥈' : '🎂'}</div><h1>${me.rank === 1 ? 'Champion !' : 'Partie terminée'}</h1><div class="ph-bigrank">${me.rank}<sup>${me.rank === 1 ? 'er' : 'e'}</sup></div><p>${me.score} points</p>
      <div class="ph-podium">${(V.podium || []).map((p, i) => `<div>${['🥇', '🥈', '🥉'][i]} ${esc(p.name)} — ${p.score}</div>`).join('')}</div></div>`;
  }
  return top;
}

/* ---------- admin (télécommande) ---------- */
function initAdmin() {
  document.body.classList.add('phone', 'admin');
  setTheme('fete');
  C.code = (() => { try { return sessionStorage.getItem('quizCode') || ''; } catch (e) { return ''; } })();
  const demander = (msg) => {
    $('#app').innerHTML = `<div class="ph-join"><div class="ph-logo">🎛️</div><h1>Télécommande</h1>${msg ? `<p class="erreur">${esc(msg)}</p>` : ''}<input id="code" inputmode="numeric" placeholder="Code admin" autocomplete="off"><button class="b-next" id="ok">Valider</button></div>`;
    const go = () => { C.code = $('#code').value.trim(); try { sessionStorage.setItem('quizCode', C.code); } catch (e) { } envoyer({ t: 'admin', code: C.code, cmd: 'hello' }); };
    $('#ok').onclick = go; $('#code').onkeydown = e => { if (e.key === 'Enter') go(); };
  };
  demander('');
  const app = $('#app');
  brancherAdmin(app, (cmd, arg) => { vibrate(25); envoyer({ t: 'admin', code: C.code, cmd, arg }); });
  connecterClient(params.get('a'), () => { if (C.code) envoyer({ t: 'admin', code: C.code, cmd: 'hello' }); }, d => {
    if (d.t === 'refuse') { try { sessionStorage.removeItem('quizCode'); } catch (e) { } demander('Code incorrect'); }
    else if (d.t === 'admin') { if (d.phase === 'buzz' && (!C.V || C.V.phase !== 'buzz')) vibrate([150, 60, 150]); C.V = d; const ouvert = !!($('.adm-salon') && $('.adm-salon').open); app.innerHTML = `<div class="adm">${htmlAdmin(d)}</div>`; if (ouvert && $('.adm-salon')) $('.adm-salon').open = true; }
  });
}

/* ---------- démarrage ---------- */
if (typeof Peer === 'undefined') document.getElementById('app').innerHTML = '<p style="padding:2rem">Erreur : js/peerjs.min.js introuvable.</p>';
else if (ROLE === 'hote') initHote();
else if (ROLE === 'joueur') initJoueur();
else initAdmin();
