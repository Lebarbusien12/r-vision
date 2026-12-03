'use strict';

/* ============================================================
   7 COMPARTIMENTS — app de révision (méthode de Leitner)
   ============================================================ */

/* ---------- constantes ---------- */

const STORE_KEY = 'rv7-data-v1';

const BOX_INTERVALS = [1, 2, 4, 8, 16, 32, 64]; // jours d'attente par compartiment
const BOX_COLORS = ['#ef5350', '#f4884a', '#ffca28', '#c0ca33', '#9ccc65', '#66bb6a', '#26a69a'];
const MIN_QUESTIONS = 7;

const PALETTE = [
  { name: 'Violet',  grad: 'linear-gradient(135deg,#8b5cf6,#6d28d9)', dot: '#8b5cf6' },
  { name: 'Rose',    grad: 'linear-gradient(135deg,#ec4899,#be185d)', dot: '#ec4899' },
  { name: 'Bleu',    grad: 'linear-gradient(135deg,#3b82f6,#1d4ed8)', dot: '#3b82f6' },
  { name: 'Turquoise', grad: 'linear-gradient(135deg,#06b6d4,#0e7490)', dot: '#06b6d4' },
  { name: 'Vert',    grad: 'linear-gradient(135deg,#10b981,#047857)', dot: '#10b981' },
  { name: 'Orange',  grad: 'linear-gradient(135deg,#f59e0b,#c2410c)', dot: '#f59e0b' },
  { name: 'Rouge',   grad: 'linear-gradient(135deg,#ef4444,#b91c1c)', dot: '#ef4444' },
  { name: 'Indigo',  grad: 'linear-gradient(135deg,#6366f1,#4338ca)', dot: '#6366f1' }
];

const EMOJIS = ['📚', '➗', '🏛️', '🌍', '🧬', '⚗️', '💻', '🎵', '🎨', '⚽', '💰', '⚖️', '🗳️', '🔧', '🦉', '📜', '🇬🇧', '🇪🇸', '🇩🇪', '🇮🇹', '🔭', '🧠', '✏️', '🔬', '🚀', '🍕'];

const SUBJECT_PRESETS = {
  'Français': { emoji: '📚', subs: ['Vocabulaire', 'Orthographe', 'Grammaire', 'Conjugaison', 'Lecture', 'Rédaction', 'Poésie'] },
  'Mathématiques': { emoji: '➗', subs: ['Calcul', 'Géométrie', 'Fractions', 'Proportions', 'Équations', 'Fonctions', 'Statistiques', 'Probabilités'] },
  'Histoire': { emoji: '🏛️', subs: ['Préhistoire', 'Antiquité', 'Moyen Âge', 'Révolution française', 'XIXe siècle', 'Guerres mondiales', 'Temps présent'] },
  'Géographie': { emoji: '🌍', subs: ['Cartographie', 'Reliefs', 'Climats', 'Villes', 'Agriculture', 'Industrie', 'Europe', 'Monde'] },
  'Sciences (SVT)': { emoji: '🧬', subs: ['Corps humain', 'Animaux', 'Plantes', 'Écosystèmes', 'Génétique', 'Évolution', 'Géologie'] },
  'Physique-Chimie': { emoji: '⚗️', subs: ['Mécanique', 'Électricité', 'Optique', 'Atomes', 'Réactions chimiques', 'Matière', 'Énergie'] },
  'Anglais': { emoji: '🇬🇧', subs: ['Vocabulary', 'Grammar', 'Irregular verbs', 'Listening', 'Reading', 'Writing'] },
  'Espagnol': { emoji: '🇪🇸', subs: ['Vocabulario', 'Gramática', 'Verbos', 'Comprensión', 'Cultura'] },
  'Allemand': { emoji: '🇩🇪', subs: ['Wortschatz', 'Grammatik', 'Verben', 'Lesen', 'Kultur'] },
  'Italien': { emoji: '🇮🇹', subs: ['Vocabolario', 'Grammatica', 'Verbi', 'Cultura'] },
  'Latin': { emoji: '📜', subs: ['Vocabulaire', 'Déclinaisons', 'Conjugaisons', 'Traduction', 'Civilisation'] },
  'Philosophie': { emoji: '🦉', subs: ['Concepts', 'Auteurs', 'Argumentation', 'Citations'] },
  'Informatique': { emoji: '💻', subs: ['Algorithmes', 'Python', 'Web', 'Bases de données', 'Réseaux', 'Systèmes'] },
  'Musique': { emoji: '🎵', subs: ['Théorie', 'Solfège', 'Instruments', 'Compositeurs', 'Histoire de la musique'] },
  'Arts plastiques': { emoji: '🎨', subs: ['Couleurs', 'Techniques', 'Artistes', 'Mouvements', 'Histoire de l’art'] },
  'EPS': { emoji: '⚽', subs: ['Règles', 'Anatomie', 'Techniques sportives'] },
  'Économie': { emoji: '💰', subs: ['Marché', 'Monnaie', 'Entreprises', 'Commerce international'] },
  'Droit': { emoji: '⚖️', subs: ['Contrats', 'Pénal', 'Civil', 'Constitution'] },
  'EMC (civique)': { emoji: '🗳️', subs: ['Citoyenneté', 'Institutions', 'Droits et devoirs'] },
  'Technologie': { emoji: '🔧', subs: ['Objets techniques', 'Énergie', 'Mécanismes', 'Programmation'] }
};

const QTYPES = {
  qcm:   { label: 'QCM', icon: '🅰️', badge: '' },
  multi: { label: 'QCM multiple', icon: '☑️', badge: 'multi' },
  vf:    { label: 'Vrai / Faux', icon: '⚖️', badge: 'vf' },
  libre: { label: 'Réponse libre', icon: '✍️', badge: 'libre' }
};

const NOTIF_HOURS = [1, 2, 4, 6, 12, 24];

/* ---------- état ---------- */

let state = load();
let route = { name: 'home' };
let session = null;
let tutorial = null;

function defaultState() {
  return {
    subjects: [],
    settings: {
      notifAsked: false,
      freqMode: 'daily',
      freqTime: '19:00',
      freqHours: 24,
      nextReminder: 0
    },
    tutorialDone: false,
    explainerSeen: false
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const data = JSON.parse(raw);
    const def = defaultState();
    return Object.assign({}, def, data, { settings: Object.assign({}, def.settings, data.settings || {}) });
  } catch (e) {
    return defaultState();
  }
}

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* stockage plein */ }
}

/* ---------- utilitaires ---------- */

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

const DAY = 86400000;
function boxOf(q) { return Math.min(7, Math.max(1, q.box || 1)); }

function isDue(q) {
  if (!q.last) return true;
  const interval = BOX_INTERVALS[boxOf(q) - 1];
  return Date.now() >= q.last + interval * DAY;
}

function dueCount(subject) {
  return subject.questions.filter(isDue).length;
}

function subjectById(id) { return state.subjects.find(s => s.id === id); }

function paletteFor(subject) { return PALETTE[(subject.colorIndex == null ? 0 : subject.colorIndex) % PALETTE.length]; }

function countByBox(subject) {
  const counts = [0, 0, 0, 0, 0, 0, 0, 0];
  subject.questions.forEach(q => { counts[boxOf(q)]++; });
  return counts;
}

/* ---------- correction des réponses libres ---------- */

function normalizeFree(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[’‘´`]/g, "'")
    .replace(/[.,;:!?"«»()\-–—_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripAccents(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d = [];
  for (let i = 0; i <= m; i++) { d[i] = []; d[i][0] = i; }
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

function properNouns(expected) {
  const tokens = String(expected || '').trim().split(/\s+/);
  const out = [];
  let newSentence = true;
  tokens.forEach(tok => {
    const clean = tok.replace(/^[«"(]+/, '').replace(/[»"),.;:!?]+$/, '');
    const endsSentence = /[.!?]$/.test(tok);
    if (clean && !newSentence && /^[A-ZÀ-ÖØ-Þ]/.test(clean) && clean.length > 1) out.push(clean);
    newSentence = endsSentence;
  });
  return out;
}

function properNounCaseOk(expected, given) {
  const givenTokens = String(given || '').trim().split(/\s+/);
  return properNouns(expected).every(p => {
    const lower = p.toLowerCase();
    const found = givenTokens.some(t => {
      const c = t.replace(/^[«"(]+/, '').replace(/[»"),.;:!?]+$/, '');
      return c.toLowerCase() === lower && /^[A-ZÀ-ÖØ-Þ]/.test(c);
    });
    return found;
  });
}

function gradeFree(expected, given) {
  const giv = normalizeFree(given);
  if (!giv) return 'empty';
  const exp = normalizeFree(expected);
  if (exp === giv) return properNounCaseOk(expected, given) ? 'correct' : 'spelling';
  const sa = stripAccents(exp), sb = stripAccents(giv);
  if (sa === sb) return 'spelling';
  if (sa.replace(/ /g, '') === sb.replace(/ /g, '')) return 'spelling';
  const a = sa, b = sb;
  const tol = a.length >= 12 ? 2 : 1;
  if (levenshtein(a, b) <= tol) return 'spelling';
  return 'wrong';
}

/* ---------- notifications ---------- */

function notifSupported() { return 'Notification' in window; }
function notifOn() { return notifSupported() && Notification.permission === 'granted'; }

function computeNextReminder() {
  const s = state.settings;
  if (s.freqMode === 'hours') {
    return Date.now() + s.freqHours * 3600000;
  }
  const parts = (s.freqTime || '19:00').split(':');
  const h = +parts[0], m = +parts[1];
  const d = new Date();
  d.setHours(h, m, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d.getTime();
}

function fireReminder() {
  const total = state.subjects.reduce((n, s) => n + dueCount(s), 0);
  try {
    new Notification('C’est l’heure de réviser ! 🎓', {
      body: total > 0 ? total + ' question' + (total > 1 ? 's' : '') + ' t’attendent dans tes compartiments.' : 'Un petit tour dans tes compartiments ?',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      tag: 'rv7-reminder'
    });
  } catch (e) { /* notification indisponible */ }
}

function scheduleReminder(notifyIfSoon) {
  const s = state.settings;
  if (!s.nextReminder) s.nextReminder = computeNextReminder();
  const late = Date.now() - s.nextReminder;
  if (late >= 0) {
    if (notifyIfSoon && notifOn() && late < 2 * 3600000) fireReminder();
    s.nextReminder = computeNextReminder();
  }
  save();
}

setInterval(() => {
  if (notifOn() && state.settings.nextReminder && Date.now() >= state.settings.nextReminder) {
    fireReminder();
    state.settings.nextReminder = computeNextReminder();
    save();
  }
}, 30000);

/* ---------- toast & confettis ---------- */

function toast(msg, kind) {
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.innerHTML = msg;
  $('#toast-root').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, 2600);
}

function confetti() {
  const bits = ['🎉', '✨', '⭐', '🎊', '💜', '🧡', '💚', '💙'];
  for (let i = 0; i < 26; i++) {
    const el = document.createElement('span');
    el.className = 'confetti';
    el.textContent = bits[Math.floor(Math.random() * bits.length)];
    el.style.left = (Math.random() * 100) + 'vw';
    el.style.animationDuration = (1.8 + Math.random() * 1.6) + 's';
    el.style.animationDelay = (Math.random() * 0.5) + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
}

/* ---------- rendu de base ---------- */

function render() {
  const view = $('#view');
  $('#btn-back').classList.toggle('hidden', route.name === 'home');
  $('#fab-bar').classList.toggle('hidden', route.name !== 'home');
  if (route.name === 'home') view.innerHTML = viewHome();
  else if (route.name === 'subject') view.innerHTML = viewSubject(route.id);
  else if (route.name === 'setup') view.innerHTML = viewSetup(route.id);
  else if (route.name === 'quiz') view.innerHTML = viewQuiz();
  else if (route.name === 'settings') view.innerHTML = viewSettings();
  else view.innerHTML = viewHome();
  afterRender();
}

function go(name, id) {
  route = { name: name, id: id };
  render();
  window.scrollTo(0, 0);
}

function afterRender() {
  if (route.name === 'home') bindHome();
  else if (route.name === 'subject') bindSubject(route.id);
  else if (route.name === 'setup') bindSetup(route.id);
  else if (route.name === 'quiz') bindQuiz();
  else if (route.name === 'settings') bindSettings();
}

/* ---------- vue accueil ---------- */

function viewHome() {
  const total = state.subjects.reduce((n, s) => n + s.questions.length, 0);
  const due = state.subjects.reduce((n, s) => n + dueCount(s), 0);
  const ready = state.subjects.filter(s => s.questions.length >= MIN_QUESTIONS);

  let cards;
  if (!state.subjects.length) {
    cards = '<div class="card empty"><div class="big">🌱</div><b>Ta première matière t’attend !</b><p class="mt">Touche le bouton <b>＋ Matière</b> pour commencer. Un tuto te guidera pas à pas.</p></div>';
  } else {
    cards = '<div class="subjects-grid">' + state.subjects.map(s => {
      const p = paletteFor(s);
      const counts = countByBox(s);
      const d = dueCount(s);
      const okN = s.questions.length >= MIN_QUESTIONS;
      return '<div class="card subject-card" data-open="' + s.id + '">' +
        '<span class="ribbon" style="background:' + p.grad + '"></span>' +
        '<div class="head">' +
          '<div class="emoji" style="background:' + p.grad + '">' + esc(s.emoji) + '</div>' +
          '<div class="meta"><div class="name">' + esc(s.name) + '</div>' +
          '<div class="desc">' + (s.desc ? esc(s.desc) : esc((s.subs || []).slice(0, 4).join(' · '))) + '</div></div>' +
        '</div>' +
        '<div class="stats">' +
          '<span class="pill">' + s.questions.length + ' question' + (s.questions.length > 1 ? 's' : '') + '</span>' +
          (d > 0 ? '<span class="pill due">🔔 ' + d + ' à réviser</span>' : '<span class="pill ok">✓ À jour</span>') +
          (okN ? '' : '<span class="pill">' + s.questions.length + '/' + MIN_QUESTIONS + ' pour démarrer</span>') +
        '</div>' +
        '<div class="boxbar">' + [1, 2, 3, 4, 5, 6, 7].map(b =>
          '<i class="f' + b + '" style="opacity:' + (counts[b] ? 1 : 0.18) + '" title="Compartiment ' + b + ' : ' + counts[b] + '"></i>'
        ).join('') + '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  return '<h1>Salut ! 👋</h1>' +
    '<p class="sub">' +
      (due > 0 ? 'Tu as <b>' + due + ' question' + (due > 1 ? 's' : '') + '</b> à réviser aujourd’hui.' : 'Rien d’urgent : tes compartiments sont à jour. 😌') +
      ' ' + total + ' question' + (total > 1 ? 's' : '') + ' au total, ' + ready.length + ' matière' + (ready.length > 1 ? 's' : '') + ' prête' + (ready.length > 1 ? 's' : '') + '.' +
    '</p>' +
    (ready.length > 1 ? '<div class="btn-row"><button class="btn good" data-action="revise-all">🚀 Réviser tout ce qui est dû</button></div>' : '') +
    '<div class="section-title">📂 Mes matières</div>' + cards;
}

function bindHome() {
  $$('#view [data-open]').forEach(el => el.addEventListener('click', () => go('subject', el.dataset.open)));
  const all = $('#view [data-action="revise-all"]');
  if (all) all.addEventListener('click', () => openSetup(null));
}

/* ---------- vue matière ---------- */

function viewSubject(id) {
  const s = subjectById(id);
  if (!s) return viewHome();
  const p = paletteFor(s);
  const counts = countByBox(s);
  const d = dueCount(s);
  const okN = s.questions.length >= MIN_QUESTIONS;

  const qRows = s.questions.length
    ? s.questions.map(q => {
        const b = boxOf(q);
        return '<div class="q-row" data-q="' + q.id + '">' +
          '<span class="box-badge" style="background:' + BOX_COLORS[b - 1] + '" title="Compartiment ' + b + '">' + b + '</span>' +
          '<div class="qtxt"><div class="t">' + esc(q.text) + '</div>' +
            '<div class="s">' + QTYPES[q.type].icon + ' ' + QTYPES[q.type].label + (q.sub ? ' · ' + esc(q.sub) : '') + '</div></div>' +
          '<div class="row-actions">' +
            '<button class="del" data-edit="' + q.id + '" title="Modifier">✏️</button>' +
            '<button class="del" data-del="' + q.id + '" title="Supprimer">🗑️</button>' +
          '</div></div>';
      }).join('')
    : '<div class="card empty"><div class="big">📝</div><b>Aucune question</b><p class="mt">Ajoute au moins <b>' + MIN_QUESTIONS + ' questions</b> pour ouvrir les 7 compartiments.</p></div>';

  return '<div class="card" style="background:' + p.grad + ';border:none">' +
      '<div style="display:flex;align-items:center;gap:12px">' +
        '<div style="font-size:2rem;background:rgba(255,255,255,0.2);width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;flex-shrink:0">' + esc(s.emoji) + '</div>' +
        '<div style="flex:1;min-width:0"><h1 style="margin:0">' + esc(s.name) + '</h1>' +
        '<div style="font-size:0.85rem;opacity:0.85">' + (s.desc ? esc(s.desc) : 'Sans description') + '</div></div>' +
        '<button class="icon-btn" data-action="edit-subject" title="Modifier la matière">✏️</button>' +
      '</div>' +
      ((s.subs || []).length ? '<div class="chips mt">' + s.subs.map(x => '<span class="chip" style="cursor:default">' + esc(x) + '</span>').join('') + '</div>' : '') +
    '</div>' +

    '<div class="card mt"><div class="section-title" style="margin-top:0">🪜 La pyramide des 7 compartiments</div>' +
      '<div class="box-7-visual">' + [1, 2, 3, 4, 5, 6, 7].map(b => {
        const h = 18 + counts[b] * 14 + b * 3;
        return '<div class="bx" style="height:' + Math.min(h, 110) + 'px;background:' + BOX_COLORS[b - 1] + (counts[b] ? '' : '88') + '"><span>' + (counts[b] || '') + '</span></div>';
      }).join('') + '</div>' +
      '<p class="sub center">' + d + ' question' + (d > 1 ? 's' : '') + ' à réviser · compartiment 1 = chaque jour → compartiment 7 = tous les 2 mois</p>' +
    '</div>' +

    '<div class="btn-row">' +
      '<button class="btn good" data-action="revise" ' + (okN ? '' : 'disabled') + '>🎯 Réviser</button>' +
      '<button class="btn" data-action="add-q">➕ Ajouter une question</button>' +
    '</div>' +
    (okN ? '' : '<p class="sub center mt">🔒 Les révisions s’ouvrent avec ' + MIN_QUESTIONS + ' questions (il en manque ' + (MIN_QUESTIONS - s.questions.length) + ').</p>') +

    '<div class="section-title">❓ Mes questions (' + s.questions.length + ')</div>' + qRows;
}

function bindSubject(id) {
  const s = subjectById(id);
  if (!s) return;
  const rev = $('#view [data-action="revise"]');
  if (rev) rev.addEventListener('click', () => openSetup(id));
  $('#view [data-action="add-q"]').addEventListener('click', () => openQuestionModal(s, null));
  $('#view [data-action="edit-subject"]').addEventListener('click', () => openSubjectModal(s));
  $$('#view [data-del]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const q = s.questions.find(x => x.id === btn.dataset.del);
    if (!q) return;
    openConfirm('Supprimer cette question ?', '“' + q.text + '”', () => {
      s.questions = s.questions.filter(x => x.id !== q.id);
      save(); render(); toast('Question supprimée 🗑️');
    });
  }));
  $$('#view [data-edit]').forEach(btn => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openQuestionModal(s, s.questions.find(x => x.id === btn.dataset.edit));
  }));
}

/* ---------- modal matière (création / édition) ---------- */

function openSubjectModal(existing) {
  const edit = !!existing;
  const presetNames = Object.keys(SUBJECT_PRESETS);
  let pickedPreset = edit && SUBJECT_PRESETS[existing.name] ? existing.name : null;

  const overlay = openOverlay(
    '<h2>' + (edit ? '✏️ Modifier la matière' : '✨ Nouvelle matière') + '</h2>' +
    '<label class="fld">Nom de la matière</label>' +
    '<input type="text" id="f-name" list="preset-list" placeholder="Ex : Français, Maths, Anglais…" value="' + esc(edit ? existing.name : '') + '" />' +
    '<datalist id="preset-list">' + presetNames.map(n => '<option value="' + esc(n) + '">').join('') + '</datalist>' +
    '<div id="preset-suggest" class="mt"></div>' +
    '<label class="fld">De quoi parle le cours ? <span style="font-weight:400">(optionnel)</span></label>' +
    '<textarea id="f-desc" placeholder="Ex : chapitre 4 — la concession…">' + esc(edit ? (existing.desc || '') : '') + '</textarea>' +
    '<label class="fld">Couleur</label><div class="color-dots" id="f-colors"></div>' +
    '<label class="fld">Icône</label><div class="emoji-pick" id="f-emoji"></div>' +
    '<label class="fld">Sous-matières <span style="font-weight:400">(sélectionne ou ajoute)</span></label>' +
    '<div class="chips" id="f-subs"></div>' +
    '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<input type="text" id="f-sub-new" placeholder="Ajouter une sous-matière…" style="flex:1" />' +
      '<button class="btn sm secondary" id="f-sub-add">➕</button>' +
    '</div>' +
    '<div class="btn-row"><button class="btn secondary" id="m-cancel">Annuler</button>' +
    '<button class="btn" id="m-save">' + (edit ? 'Enregistrer' : 'Créer la matière 🎉') + '</button></div>'
  );

  let colorIdx = edit ? (existing.colorIndex || 0) : state.subjects.length % PALETTE.length;
  let emoji = edit ? existing.emoji : '📚';
  let subs = edit ? (existing.subs || []).slice() : [];

  function renderPresetSuggest() {
    const name = $('#f-name').value.trim();
    const box = $('#preset-suggest');
    const match = presetNames.find(n => n.toLowerCase() === name.toLowerCase());
    if (match && match !== pickedPreset) {
      pickedPreset = match;
      emoji = SUBJECT_PRESETS[match].emoji;
      if (!subs.length) subs = SUBJECT_PRESETS[match].subs.slice();
      renderEmoji(); renderSubs();
      box.innerHTML = '<p class="sub">💡 « ' + esc(match) + ' » existe : sous-matières suggérées ci-dessous !</p>';
    } else if (!match) {
      box.innerHTML = '';
    }
  }

  function renderColors() {
    $('#f-colors').innerHTML = PALETTE.map((p, i) =>
      '<div class="color-dot' + (i === colorIdx % PALETTE.length ? ' on' : '') + '" data-i="' + i + '" style="background:' + p.grad + '" title="' + p.name + '"></div>'
    ).join('');
    $$('#f-colors .color-dot').forEach(d => d.addEventListener('click', () => { colorIdx = +d.dataset.i; renderColors(); }));
  }

  function renderEmoji() {
    const list = edit ? [emoji].concat(EMOJIS.filter(e => e !== emoji)) : EMOJIS;
    $('#f-emoji').innerHTML = list.map(e =>
      '<button type="button" class="' + (e === emoji ? 'on' : '') + '" data-e="' + e + '">' + e + '</button>'
    ).join('');
    $$('#f-emoji button').forEach(b => b.addEventListener('click', () => { emoji = b.dataset.e; renderEmoji(); }));
  }

  function renderSubs() {
    $('#f-subs').innerHTML = subs.length
      ? subs.map((x, i) => '<span class="chip on" data-i="' + i + '">' + esc(x) + '<span class="x">✕</span></span>').join('')
      : '<span class="sub">Aucune sous-matière — ajoute-en pour classer tes questions.</span>';
    $$('#f-subs .chip').forEach(c => c.addEventListener('click', () => { subs.splice(+c.dataset.i, 1); renderSubs(); }));
  }

  $('#f-name').addEventListener('input', renderPresetSuggest);
  $('#f-sub-add').addEventListener('click', addSub);
  $('#f-sub-new').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addSub(); } });
  function addSub() {
    const v = $('#f-sub-new').value.trim();
    if (v && !subs.some(x => x.toLowerCase() === v.toLowerCase())) subs.push(v);
    $('#f-sub-new').value = '';
    renderSubs();
  }

  renderColors(); renderEmoji(); renderSubs();
  if (edit) renderPresetSuggest();

  $('#m-cancel').addEventListener('click', closeOverlay);
  $('#m-save').addEventListener('click', () => {
    const name = $('#f-name').value.trim();
    if (!name) { toast('Donne un nom à ta matière 😉', 'bad'); return; }
    const desc = $('#f-desc').value.trim();
    if (edit) {
      existing.name = name; existing.desc = desc; existing.emoji = emoji;
      existing.colorIndex = colorIdx % PALETTE.length; existing.subs = subs;
      save(); closeOverlay(); render(); toast('Matière mise à jour ✅');
    } else {
      const dup = state.subjects.find(x => x.name.toLowerCase() === name.toLowerCase());
      if (dup) { toast('Cette matière existe déjà 🙂', 'bad'); return; }
      const preset = SUBJECT_PRESETS[presetNames.find(n => n.toLowerCase() === name.toLowerCase()) || ''] || null;
      state.subjects.push({
        id: uid(), name: name, desc: desc,
        emoji: preset ? preset.emoji : emoji,
        colorIndex: colorIdx % PALETTE.length,
        subs: subs.length ? subs : (preset ? preset.subs.slice() : []),
        questions: []
      });
      save(); closeOverlay();
      const created = state.subjects[state.subjects.length - 1];
      go('subject', created.id);
      toast('Matière créée 🎉 Ajoute 7 questions !', 'good');
    }
  });
  setTimeout(() => { const f = $('#f-name'); if (f) f.focus(); }, 60);
}

/* ---------- modal question ---------- */

function openQuestionModal(subject, existing) {
  const edit = !!existing;
  let type = edit ? existing.type : 'qcm';
  let sub = edit ? (existing.sub || '') : '';
  let choices = edit && existing.choices ? existing.choices.slice() : ['', ''];
  let answerIdx = edit && type === 'qcm' ? existing.answer : 0;
  let answerSet = edit && type === 'multi' ? new Set(existing.answer || []) : new Set([0]);
  let vf = edit && type === 'vf' ? existing.answer : true;
  let qText = edit ? existing.text : '';
  let answerText = edit && type === 'libre' ? existing.answer : '';
  const subOptions = subject.subs || [];

  function body() {
    let html = '<div class="chips">' + Object.keys(QTYPES).map(t =>
      '<span class="chip' + (t === type ? ' on' : '') + '" data-t="' + t + '">' + QTYPES[t].icon + ' ' + QTYPES[t].label + '</span>'
    ).join('') + '</div>';
    html += '<label class="fld">La question</label><textarea id="f-q" placeholder="Ex : Quelle est la capitale du Japon ?">' + esc(qText) + '</textarea>';
    if (subOptions.length) {
      html += '<label class="fld">Sous-matière</label><div class="chips">' +
        subOptions.map(x => '<span class="chip' + (x === sub ? ' on' : '') + '" data-sub="' + esc(x) + '">' + esc(x) + '</span>').join('') + '</div>';
    }
    if (type === 'qcm' || type === 'multi') {
      html += '<label class="fld">' + (type === 'qcm' ? 'Coche la BONNE réponse ✅' : 'Coche TOUTES les bonnes réponses ✅') + '</label>';
      choices.forEach((c, i) => {
        html += '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">' +
          '<input type="' + (type === 'qcm' ? 'radio' : 'checkbox') + '" name="ans" data-i="' + i + '" ' +
            (type === 'qcm' ? (i === answerIdx ? 'checked' : '') : (answerSet.has(i) ? 'checked' : '')) + ' style="width:22px;height:22px;flex-shrink:0" />' +
          '<input type="text" class="f-choice" data-i="' + i + '" placeholder="Réponse ' + (i + 1) + '" value="' + esc(c) + '" style="flex:1" />' +
          (choices.length > 2 ? '<button type="button" class="del" data-rm="' + i + '" style="color:var(--bad);font-size:1.1rem">✕</button>' : '') +
        '</div>';
      });
      html += '<button type="button" class="btn sm ghost" id="f-add-choice">➕ Ajouter un choix</button>';
    } else if (type === 'vf') {
      html += '<label class="fld">Bonne réponse</label><div class="chips">' +
        '<span class="chip' + (vf === true ? ' on' : '') + '" data-vf="1">✔️ Vrai</span>' +
        '<span class="chip' + (vf === false ? ' on' : '') + '" data-vf="0">✖️ Faux</span></div>';
    } else {
      html += '<label class="fld">La réponse attendue</label>' +
        '<input type="text" id="f-a" placeholder="Ex : Tokyo" value="' + esc(answerText) + '" />' +
        '<p class="sub mt">😊 Espaces, majuscules et ponctuation ignorés. S’il n’y a <b>que</b> des fautes d’orthographe, c’est compté juste (avec un rappel !).</p>';
    }
    return html;
  }

  openOverlay(
    '<h2>' + (edit ? '✏️ Modifier la question' : '➕ Nouvelle question') + '</h2>' +
    '<div id="q-body">' + body() + '</div>' +
    '<div class="btn-row"><button class="btn secondary" id="m-cancel">Annuler</button>' +
    '<button class="btn" id="m-save">' + (edit ? 'Enregistrer' : 'Ajouter ➕') + '</button></div>'
  );

  // récupère ce qui est tapé avant de redessiner, pour ne rien perdre
  function capture() {
    const qt = $('#f-q');
    if (qt) qText = qt.value;
    const at = $('#f-a');
    if (at) answerText = at.value;
    const cs = $$('#q-body .f-choice');
    if (cs.length === choices.length) choices = cs.map(inp => inp.value);
    const marked = $$('#q-body input[name="ans"]');
    if (marked.length) {
      if (type === 'qcm') {
        const gi = marked.findIndex(r => r.checked);
        if (gi >= 0) answerIdx = gi;
      } else {
        const s = new Set();
        marked.forEach((r, i) => { if (r.checked) s.add(i); });
        if (s.size) answerSet = s;
      }
    }
  }

  function refresh() { capture(); $('#q-body').innerHTML = body(); bindBody(); }

  function bindBody() {
    $$('#q-body .chip[data-t]').forEach(c => c.addEventListener('click', () => { type = c.dataset.t; refresh(); }));
    $$('#q-body .chip[data-sub]').forEach(c => c.addEventListener('click', () => { sub = c.dataset.sub; refresh(); }));
    $$('#q-body .chip[data-vf]').forEach(c => c.addEventListener('click', () => { vf = c.dataset.vf === '1'; refresh(); }));
    const addC = $('#f-add-choice');
    if (addC) addC.addEventListener('click', () => { choices.push(''); refresh(); });
    $$('#q-body [data-rm]').forEach(b => b.addEventListener('click', () => {
      choices.splice(+b.dataset.rm, 1);
      if (type === 'qcm') answerIdx = 0; else answerSet = new Set([0]);
      refresh();
    }));
    $$('#q-body input[name="ans"]').forEach(r => r.addEventListener('change', () => {
      if (type === 'qcm') answerIdx = +r.dataset.i;
      else if (r.checked) answerSet.add(+r.dataset.i);
      else answerSet.delete(+r.dataset.i);
    }));
  }
  bindBody();

  $('#m-cancel').addEventListener('click', closeOverlay);
  $('#m-save').addEventListener('click', () => {
    const text = $('#f-q').value.trim();
    if (!text) { toast('Écris ta question 😉', 'bad'); return; }

    const q = {
      id: edit ? existing.id : uid(), type: type, text: text, sub: sub,
      box: edit ? boxOf(existing) : 1, last: edit ? existing.last : 0,
      stats: edit ? (existing.stats || { ok: 0, ko: 0 }) : { ok: 0, ko: 0 }
    };

    if (type === 'qcm' || type === 'multi') {
      const vals = $$('#q-body .f-choice').map(inp => inp.value.trim());
      const marked = $$('#q-body input[name="ans"]');
      if (vals.some(v => !v)) { toast('Remplis tous les choix 😉', 'bad'); return; }
      if (vals.length < 2) { toast('Il faut au moins 2 choix', 'bad'); return; }
      let good;
      if (type === 'qcm') {
        good = marked.findIndex(r => r.checked);
        if (good < 0) { toast('Coche la bonne réponse ✅', 'bad'); return; }
      } else {
        good = marked.map((r, i) => r.checked ? i : -1).filter(i => i >= 0);
        if (!good.length) { toast('Coche au moins une bonne réponse ✅', 'bad'); return; }
      }
      q.choices = vals;
      q.answer = good;
    } else if (type === 'vf') {
      q.answer = vf;
    } else {
      const a = $('#f-a').value.trim();
      if (!a) { toast('Écris la réponse attendue 😉', 'bad'); return; }
      q.answer = a;
    }

    if (edit) {
      const i = subject.questions.findIndex(x => x.id === q.id);
      subject.questions[i] = q;
      toast('Question modifiée ✅');
    } else {
      subject.questions.push(q);
      const n = subject.questions.length;
      toast(n === MIN_QUESTIONS ? '🎉 7 questions ! Les révisions sont ouvertes !' : 'Question ajoutée (' + n + '/' + MIN_QUESTIONS + ') ✅', 'good');
    }
    save(); closeOverlay(); render();
  });
  setTimeout(() => { const f = $('#f-q'); if (f) f.focus(); }, 60);
}

/* ---------- préparation de session (compartiments) ---------- */

let setupSel = { boxes: new Set([1]), subjectIds: new Set() };

function openSetup(subjectId) {
  setupSel = { boxes: new Set([1]), subjectIds: new Set() };
  go('setup', subjectId);
}

function eligibleSubjects() {
  return state.subjects.filter(s => s.questions.length >= MIN_QUESTIONS);
}

function viewSetup(subjectId) {
  const list = subjectId ? [subjectById(subjectId)].filter(Boolean) : eligibleSubjects();
  if (!list.length) {
    return '<div class="card empty"><div class="big">🔒</div><b>Pas encore de matière prête</b><p class="mt">Il faut au moins une matière avec <b>' + MIN_QUESTIONS + ' questions</b>.</p><div class="mt"><button class="btn" data-action="home">🏠 Retour</button></div></div>';
  }
  if (!setupSel.subjectIds.size) list.forEach(s => setupSel.subjectIds.add(s.id));

  let pool = 0;
  list.forEach(s => s.questions.forEach(q => {
    if (setupSel.subjectIds.has(s.id) && setupSel.boxes.has(boxOf(q)) && isDue(q)) pool++;
  }));

  const dueInBox = (b) => list.some(s => s.questions.some(q => setupSel.subjectIds.has(s.id) && boxOf(q) === b && isDue(q)));

  const boxesCells = [1, 2, 3, 4, 5, 6, 7].map(b => {
    const n = list.reduce((acc, s) => acc + s.questions.filter(q => setupSel.subjectIds.has(s.id) && boxOf(q) === b).length, 0);
    return '<div class="box-cell b' + b + (setupSel.boxes.has(b) ? ' on' : '') + '" data-box="' + b + '">' +
      '<div class="num">' + b + '</div><div class="cnt">' + n + (dueInBox(b) ? ' 🔔' : '') + '</div></div>';
  }).join('');

  const subjChips = list.map(s =>
    '<span class="chip' + (setupSel.subjectIds.has(s.id) ? ' on' : '') + '" data-sid="' + s.id + '">' + esc(s.emoji) + ' ' + esc(s.name) + '</span>'
  ).join('');

  return '<h1>🎯 Préparer la révision</h1>' +
    '<p class="sub">Choisis les compartiments à réviser (les 🔔 sont dus) et les matières.</p>' +
    '<div class="card"><div class="section-title" style="margin-top:0">🪜 Compartiments</div>' +
      '<div class="box-pick">' + boxesCells + '</div>' +
      '<div class="btn-row"><button class="btn sm secondary" data-action="due-only">🔔 Les dus</button>' +
      '<button class="btn sm secondary" data-action="all-boxes">Tous</button></div>' +
    '</div>' +
    (subjectId ? '' : '<div class="card mt"><div class="section-title" style="margin-top:0">📚 Matières</div><div class="chips">' + subjChips + '</div></div>') +
    '<div class="card mt center">' +
      '<div style="font-size:2rem">🎲 ' + pool + ' question' + (pool > 1 ? 's' : '') + '</div>' +
      '<p class="sub">Ordre <b>totalement aléatoire</b> · le type de question te sera rappelé pendant la révision.</p>' +
    '</div>' +
    '<div class="btn-row">' +
      (pool > 0
        ? '<button class="btn good" data-action="start">C’est parti ! 🚀</button>'
        : '<button class="btn ghost" data-action="start-force">Rien de dû — réviser quand même 😤</button>') +
    '</div>';
}

function bindSetup(subjectId) {
  $$('#view .box-cell').forEach(c => c.addEventListener('click', () => {
    const b = +c.dataset.box;
    if (setupSel.boxes.has(b)) { if (setupSel.boxes.size > 1) setupSel.boxes.delete(b); }
    else setupSel.boxes.add(b);
    render();
  }));
  $$('#view [data-sid]').forEach(c => c.addEventListener('click', () => {
    const id = c.dataset.sid;
    if (setupSel.subjectIds.size === 1 && setupSel.subjectIds.has(id)) return;
    if (setupSel.subjectIds.has(id)) setupSel.subjectIds.delete(id); else setupSel.subjectIds.add(id);
    render();
  }));
  const dueBtn = $('#view [data-action="due-only"]');
  if (dueBtn) dueBtn.addEventListener('click', () => {
    const list = subjectId ? [subjectById(subjectId)].filter(Boolean) : eligibleSubjects();
    setupSel.boxes = new Set([1, 2, 3, 4, 5, 6, 7].filter(b =>
      list.some(s => s.questions.some(q => setupSel.subjectIds.has(s.id) && boxOf(q) === b && isDue(q)))
    ));
    if (!setupSel.boxes.size) setupSel.boxes.add(1);
    render();
  });
  const allBtn = $('#view [data-action="all-boxes"]');
  if (allBtn) allBtn.addEventListener('click', () => { setupSel.boxes = new Set([1, 2, 3, 4, 5, 6, 7]); render(); });
  const start = $('#view [data-action="start"]');
  if (start) start.addEventListener('click', () => startSession(false));
  const force = $('#view [data-action="start-force"]');
  if (force) force.addEventListener('click', () => {
    setupSel.boxes = new Set([1, 2, 3, 4, 5, 6, 7]);
    startSession(true);
  });
  const home = $('#view [data-action="home"]');
  if (home) home.addEventListener('click', () => go('home'));
}

function startSession(force) {
  const list = route.id ? [subjectById(route.id)].filter(Boolean) : eligibleSubjects();
  let pool = [];
  list.forEach(s => s.questions.forEach(q => {
    if (setupSel.subjectIds.has(s.id) && (force || (setupSel.boxes.has(boxOf(q)) && isDue(q)))) {
      pool.push({ subjectId: s.id, qid: q.id });
    }
  }));
  if (!pool.length) { toast('Aucune question à réviser 😴', 'bad'); return; }
  pool = shuffle(pool); // ordre ABSOLUMENT aléatoire
  session = { items: pool, idx: 0, ok: 0, spelling: 0, ko: 0, results: [] };
  go('quiz');
}

/* ---------- déroulé d'une question ---------- */

function curItem() {
  if (!session || session.idx >= session.items.length) return null;
  const it = session.items[session.idx];
  const subject = subjectById(it.subjectId);
  if (!subject) return null;
  return { subject: subject, q: subject.questions.find(x => x.id === it.qid) };
}

function viewQuiz() {
  const cur = curItem();
  if (!cur || !cur.q) return viewQuizEnd();
  const subject = cur.subject, q = cur.q;
  const p = paletteFor(subject);
  const t = QTYPES[q.type];
  let answerHtml = '';

  if (q.type === 'vf') {
    answerHtml = '<div class="btn-row">' +
      '<button class="btn good" data-ans="1">✔️ Vrai</button>' +
      '<button class="btn" style="background:linear-gradient(135deg,#ef4444,#b91c1c)" data-ans="0">✖️ Faux</button></div>';
  } else if (q.type === 'qcm' || q.type === 'multi') {
    const order = shuffle(q.choices.map((_, i) => i));
    answerHtml = '<div id="choices">' + order.map((ci, pos) =>
      '<button class="choice-btn" data-ci="' + ci + '">' +
        '<span class="letter">' + 'ABCDEFGH'.charAt(pos) + '</span>' + esc(q.choices[ci]) + '</button>'
    ).join('') + '</div>' +
    (q.type === 'multi' ? '<div class="btn-row"><button class="btn" data-ans="multi">Valider ✅</button></div>' : '');
  } else {
    answerHtml = '<div style="display:flex;gap:8px;margin-top:6px">' +
      '<input type="text" id="f-answer" placeholder="Écris ta réponse…" autocomplete="off" style="flex:1" />' +
      '<button class="btn" data-ans="libre">OK</button></div>';
  }

  return '<div class="quiz-tint" style="background:radial-gradient(700px 340px at 50% 0%,' + p.dot + '38, transparent 72%)">' +
    '<div class="progress-track"><div class="progress-fill" style="width:' + (session.idx / session.items.length * 100) + '%"></div></div>' +
    '<div class="quiz-top">' +
      '<span class="type-badge ' + t.badge + '">' + t.icon + ' ' + t.label + '</span>' +
      '<span class="chip" style="cursor:default;background:' + p.grad + ';border:none">' + esc(subject.emoji) + ' ' + esc(subject.name) + (q.sub ? ' · ' + esc(q.sub) : '') + '</span>' +
      '<span class="sub" style="margin-left:auto">' + (session.idx + 1) + '/' + session.items.length + '</span>' +
    '</div>' +
    '<div class="card qcard" id="qcard" style="background:linear-gradient(rgba(23,11,46,0.45),rgba(23,11,46,0.45)),' + p.grad + ';border:none">' + esc(q.text) + '</div>' +
    '<div id="answer-zone">' + answerHtml + '</div>' +
    '<div id="feedback-zone"></div>' +
    '<div class="center mt"><button class="btn ghost sm" id="quiz-quit">Quitter la révision</button></div>' +
  '</div>';
}

function bindQuiz() {
  const cur = curItem();
  if (!cur || !cur.q) { bindQuizEnd(); return; }
  const q = cur.q;
  $('#quiz-quit').addEventListener('click', () => {
    openConfirm('Quitter la révision ?', 'Ta progression dans cette session sera perdue.', () => { session = null; go('home'); });
  });

  if (q.type === 'vf') {
    $$('#answer-zone [data-ans]').forEach(b => b.addEventListener('click', () => resolve(b.dataset.ans === '1')));
  } else if (q.type === 'qcm') {
    $$('#choices .choice-btn').forEach(b => b.addEventListener('click', () => {
      const ci = +b.dataset.ci;
      $$('#choices .choice-btn').forEach(x => { x.disabled = true; });
      b.classList.add(ci === q.answer ? 'correct' : 'wrong');
      if (ci !== q.answer) {
        const goodBtn = $$('#choices .choice-btn').find(x => +x.dataset.ci === q.answer);
        if (goodBtn) goodBtn.classList.add('correct');
      }
      resolve(ci === q.answer);
    }));
  } else if (q.type === 'multi') {
    $$('#choices .choice-btn').forEach(b => b.addEventListener('click', () => b.classList.toggle('picked')));
    $('#answer-zone [data-ans="multi"]').addEventListener('click', () => {
      const picked = $$('#choices .choice-btn.picked').map(x => +x.dataset.ci).sort((a, b) => a - b);
      const good = q.answer.slice().sort((a, b) => a - b);
      resolve(picked.join(',') === good.join(','), picked);
    });
  } else {
    const input = $('#f-answer');
    input.focus();
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitFree(); });
    $('#answer-zone [data-ans="libre"]').addEventListener('click', submitFree);
    function submitFree() {
      const given = input.value;
      const grade = gradeFree(q.answer, given);
      if (grade === 'empty') { toast('Écris quelque chose 😉'); return; }
      resolve(grade === 'correct' || grade === 'spelling', null, grade);
    }
  }
}

function resolve(correct, pickedSet, grade) {
  const cur = curItem();
  const q = cur.q, subject = cur.subject;
  const from = boxOf(q);
  const to = correct ? Math.min(7, from + 1) : 1;
  q.box = to; q.last = Date.now();
  if (correct) q.stats.ok++; else q.stats.ko++;
  save();

  if (correct) session.ok++; else session.ko++;
  if (grade === 'spelling') session.spelling++;
  session.results.push({ q: q, from: from, to: to, correct: correct, grade: grade, subjectName: subject.name, subjectEmoji: subject.emoji });

  const fz = $('#feedback-zone');
  const az = $('#answer-zone');
  if (az) az.querySelectorAll('button, input').forEach(el => { el.disabled = true; });

  let html = '';
  if (grade === 'spelling') {
    html = '<div class="feedback warn"><div class="ftitle">✅ Presque ! La réponse est bonne…</div>' +
      '<div class="fdetail">…il n’y a que des <b>fautes d’orthographe</b> 📝<br>Réponse attendue : <b>' + esc(q.answer) + '</b></div></div>';
  } else if (correct) {
    html = '<div class="feedback good"><div class="ftitle">🎉 Bravo, c’est exact !</div>' +
      (q.type === 'libre' ? '<div class="fdetail">Réponse : <b>' + esc(q.answer) + '</b></div>' : '') + '</div>';
  } else {
    let expected = '';
    if (q.type === 'vf') expected = q.answer ? 'Vrai ✔️' : 'Faux ✖️';
    else if (q.type === 'qcm') expected = q.choices[q.answer];
    else if (q.type === 'multi') expected = q.answer.map(i => q.choices[i]).join(' + ');
    else expected = q.answer;
    html = '<div class="feedback bad"><div class="ftitle">😕 Raté !</div>' +
      '<div class="fdetail">La bonne réponse était : <b>' + esc(expected) + '</b></div></div>';
  }
  html += '<div class="box-move">' +
    '<span class="box-anim"><span class="box-dot" style="background:' + BOX_COLORS[from - 1] + '">' + from + '</span>' +
    '<span class="' + (correct ? 'arrow-up' : 'arrow-down') + '">' + (correct ? '⬆️' : '⬇️') + '</span>' +
    '<span class="box-dot" style="background:' + BOX_COLORS[to - 1] + '">' + to + '</span></span>' +
    '<span>' + (correct ? (to === 7 ? 'Compartiment 7, le sommet ! 🏔️' : 'Monte au compartiment ' + to + ' !') : 'Retour au compartiment 1…') + '</span></div>' +
    '<div class="btn-row"><button class="btn good block" id="next-q">' +
      (session.idx + 1 >= session.items.length ? 'Voir mon score 🏁' : 'Question suivante →') + '</button></div>';
  fz.innerHTML = html;
  $('#next-q').addEventListener('click', nextQuestion);
  $('#next-q').focus();
  if (correct && Math.random() < 0.25) confetti();
}

function nextQuestion() {
  session.idx++;
  render();
  window.scrollTo(0, 0);
}

/* ---------- fin de session ---------- */

function viewQuizEnd() {
  const s = session;
  if (!s) return viewHome();
  const total = s.results.length;
  const pct = total ? Math.round((s.ok + s.spelling) / total * 100) : 0;
  const emoji = pct >= 80 ? '🏆' : pct >= 50 ? '💪' : '🌱';
  const moves = s.results.map(r =>
    '<div class="q-row"><div class="qtxt"><div class="t">' + (r.correct ? '✅' : '❌') + ' ' + esc(r.q.text) + '</div>' +
    '<div class="s">' + esc(r.subjectEmoji) + ' ' + esc(r.subjectName) + (r.grade === 'spelling' ? ' · fautes d’orthographe seulement' : '') + '</div></div>' +
    '<span class="box-badge" style="background:' + BOX_COLORS[r.to - 1] + '">' + r.from + '→' + r.to + '</span></div>'
  ).join('');

  return '<div class="card score-hero">' +
    '<div class="big-emoji">' + emoji + '</div>' +
    '<div class="score">' + pct + '%</div>' +
    '<p class="sub">' + s.ok + ' sans faute · ' + s.spelling + ' avec seulement des fautes d’orthographe · ' + s.ko + ' ratée' + (s.ko > 1 ? 's' : '') + '</p>' +
    '<p class="sub mt">Les questions réussies ont monté d’un compartiment ⬆️<br>Les autres retournent au compartiment 1 ⬇️ — on les reverra bientôt !</p>' +
  '</div>' +
  '<div class="section-title">📋 Détail</div>' + moves +
  '<div class="btn-row"><button class="btn good" id="end-home">🏠 Retour à l’accueil</button></div>';
}

function bindQuizEnd() {
  const b = $('#end-home');
  if (b) b.addEventListener('click', () => { session = null; go('home'); });
}

/* ---------- réglages ---------- */

function viewSettings() {
  const s = state.settings;
  const perm = notifSupported() ? Notification.permission : 'unsupported';
  return '<h1>⚙️ Réglages</h1>' +
    '<div class="card">' +
      '<div class="section-title" style="margin-top:0">🔔 Rappels de révision</div>' +
      '<div class="switch-row"><div><div class="lbl">Notifications</div>' +
      '<div class="hint">' + (perm === 'granted' ? 'Autorisées ✅' : perm === 'denied' ? 'Refusées dans le navigateur 😕' : perm === 'unsupported' ? 'Non disponibles ici' : 'Avec ton accord uniquement') + '</div></div>' +
      '<label class="toggle"><input type="checkbox" id="s-notif" ' + (perm === 'granted' ? 'checked' : '') + ' ' + (perm === 'denied' || perm === 'unsupported' ? 'disabled' : '') + ' /><span class="track"><span class="knob"></span></span></label></div>' +
      '<label class="fld">Fréquence des rappels</label>' +
      '<div class="chips">' +
        '<span class="chip' + (s.freqMode === 'daily' ? ' on' : '') + '" data-freq="daily">📅 Chaque jour</span>' +
        '<span class="chip' + (s.freqMode === 'hours' ? ' on' : '') + '" data-freq="hours">⏱️ Toutes les X heures</span>' +
      '</div>' +
      (s.freqMode === 'daily'
        ? '<label class="fld">Heure du rappel</label><input type="time" id="s-time" value="' + esc(s.freqTime) + '" />'
        : '<label class="fld">Intervalle</label><select id="s-hours">' +
            NOTIF_HOURS.map(h => '<option value="' + h + '"' + (h === s.freqHours ? ' selected' : '') + '>' + h + ' h</option>').join('') + '</select>') +
      '<div class="btn-row"><button class="btn sm secondary" id="s-test">Tester 🔈</button></div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="section-title" style="margin-top:0">🎓 Apprendre</div>' +
      '<div class="btn-row"><button class="btn secondary" id="s-explain">🪜 Comprendre les 7 compartiments</button>' +
      '<button class="btn secondary" id="s-tuto">🧭 Relancer le tutoriel</button></div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="section-title" style="margin-top:0">💾 Mes données</div>' +
      '<p class="sub">Tout est stocké sur ton appareil, rien ne part sur Internet.</p>' +
      '<div class="btn-row"><button class="btn sm secondary" id="s-export">⬇️ Sauvegarder</button>' +
      '<button class="btn sm secondary" id="s-import">⬆️ Restaurer</button>' +
      '<button class="btn sm ghost" id="s-reset">Tout effacer 🗑️</button></div>' +
      '<input type="file" id="s-file" accept="application/json" class="hidden" />' +
    '</div>';
}

function bindSettings() {
  const s = state.settings;
  const notifToggle = $('#s-notif');
  if (notifToggle) notifToggle.addEventListener('change', () => {
    if (!notifSupported()) return;
    const p = Notification.permission === 'default' ? Notification.requestPermission() : Promise.resolve(Notification.permission);
    p.then(perm => {
      state.settings.notifAsked = true;
      if (perm === 'granted') {
        s.nextReminder = computeNextReminder();
        toast('Rappels activés 🔔', 'good');
      } else {
        toast('Rappels refusés 😕', 'bad');
        notifToggle.checked = false;
      }
      save(); render();
    });
  });

  $$('#view [data-freq]').forEach(c => c.addEventListener('click', () => {
    s.freqMode = c.dataset.freq;
    s.nextReminder = computeNextReminder();
    save(); render();
  }));

  const time = $('#s-time');
  if (time) time.addEventListener('change', () => { s.freqTime = time.value || '19:00'; s.nextReminder = computeNextReminder(); save(); toast('Rappel programmé à ' + s.freqTime + ' ⏰'); });
  const hours = $('#s-hours');
  if (hours) hours.addEventListener('change', () => { s.freqHours = +hours.value; s.nextReminder = computeNextReminder(); save(); toast('Rappel toutes les ' + s.freqHours + ' h ⏱️'); });

  $('#s-test').addEventListener('click', () => {
    if (!notifSupported()) { toast('Notifications non disponibles ici', 'bad'); return; }
    if (Notification.permission === 'granted') fireReminder();
    else Notification.requestPermission().then(p => { if (p === 'granted') fireReminder(); else toast('Autorisation refusée', 'bad'); });
  });

  $('#s-explain').addEventListener('click', openExplainer);
  $('#s-tuto').addEventListener('click', () => startTutorial());

  $('#s-export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sauvegarde-7compartiments.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $('#s-import').addEventListener('click', () => $('#s-file').click());
  $('#s-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data.subjects) throw new Error('format');
        state = Object.assign(defaultState(), data);
        save(); render(); toast('Sauvegarde restaurée ✅', 'good');
      } catch (err) { toast('Fichier invalide 😕', 'bad'); }
    };
    reader.readAsText(file);
  });
  $('#s-reset').addEventListener('click', () => openConfirm('Tout effacer ?', 'Toutes tes matières et questions seront supprimées définitivement.', () => {
    state = defaultState(); save(); go('home'); toast('Tout est effacé 🗑️');
  }));
}

/* ---------- overlay / confirm ---------- */

function openOverlay(innerHtml) {
  const root = $('#overlay-root');
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = '<div class="sheet">' + innerHtml + '</div>';
  root.innerHTML = '';
  root.appendChild(ov);
  return ov;
}

function closeOverlay() { $('#overlay-root').innerHTML = ''; }

function openConfirm(title, detail, onYes) {
  const ov = openOverlay('<h2>' + esc(title) + '</h2><p class="sub mt">' + esc(detail) + '</p>' +
    '<div class="btn-row"><button class="btn secondary" id="c-no">Annuler</button>' +
    '<button class="btn" style="background:linear-gradient(135deg,#ef4444,#b91c1c)" id="c-yes">Confirmer</button></div>');
  $('#c-no', ov).addEventListener('click', closeOverlay);
  $('#c-yes', ov).addEventListener('click', () => { closeOverlay(); onYes(); });
}

/* ---------- mode explicatif (schémas + étapes) ---------- */

function staircaseSvg(hint) {
  let boxes = '';
  for (let i = 0; i < 7; i++) {
    const x = 18 + i * 38, y = 95 - i * 11;
    boxes += '<rect x="' + x + '" y="' + y + '" width="30" height="18" rx="4" fill="' + BOX_COLORS[i] + '"/>' +
      '<text x="' + (x + 15) + '" y="' + (y + 13) + '" class="box-label" text-anchor="middle">' + (i + 1) + '</text>';
  }
  return '<svg viewBox="0 0 300 120">' + boxes +
    '<path d="M25 90 L280 18" stroke="#fff" stroke-width="3" stroke-dasharray="6 5" opacity="0.7"/>' +
    '<text x="150" y="115" class="hint" text-anchor="middle">' + hint + '</text></svg>';
}

function miniBoxes() {
  return '<rect x="30" y="60" width="55" height="42" rx="8" fill="#ef5350"/><text x="57" y="87" class="box-label" text-anchor="middle">1</text>' +
    '<rect x="150" y="22" width="55" height="42" rx="8" fill="#26a69a"/><text x="177" y="49" class="box-label" text-anchor="middle">2</text>';
}

const EXPLAINER_PAGES = [
  {
    emoji: '🧠', title: 'Ton cerveau oublie… c’est normal !',
    text: 'Sans revoir le cours, tu oublies la moitié en quelques jours. La solution : revoir au BON moment, juste avant d’oublier.',
    svg: '<svg viewBox="0 0 300 120"><path d="M20 20 C60 20 60 95 130 98 S 250 100 285 100" fill="none" stroke="#fb7185" stroke-width="4" stroke-linecap="round"/><text x="24" y="16" class="hint">100 %</text><text x="150" y="114" class="hint">le temps qui passe →</text><text x="190" y="55" class="hint">tu oublies 💨</text></svg>'
  },
  {
    emoji: '🪜', title: 'La pyramide des 7 compartiments',
    text: 'Chaque question vit dans un des 7 compartiments. Plus elle monte, mieux tu la connais — et moins souvent il faut la revoir.',
    svg: staircaseSvg('Compartiment 1 = chaque jour · Compartiment 7 = tous les 2 mois')
  },
  {
    emoji: '✅', title: 'Bonne réponse ? On monte !',
    text: 'Une bonne réponse fait grimper la question d’un compartiment. Elle reviendra plus tard : l’attente grave la mémoire !',
    svg: '<svg viewBox="0 0 300 120">' + miniBoxes() + '<path d="M95 70 L140 52" stroke="#34d399" stroke-width="4" stroke-linecap="round"/><text x="120" y="100" class="hint">je sais ! ⬆️</text></svg>'
  },
  {
    emoji: '❌', title: 'Erreur ? On retourne au 1er !',
    text: 'Une erreur renvoie la question tout en bas. Pas de panique : tu la reverras demain, jusqu’à ce qu’elle monte pour de bon.',
    svg: '<svg viewBox="0 0 300 120">' + miniBoxes() + '<path d="M140 52 L100 70" stroke="#fb7185" stroke-width="4" stroke-linecap="round"/><text x="140" y="100" class="hint">oups… ⬇️</text></svg>'
  },
  {
    emoji: '🎲', title: 'Ordre 100 % aléatoire',
    text: 'Chaque session mélange les questions au hasard : impossible de deviner par la position, ton cerveau apprend vraiment.',
    svg: '<svg viewBox="0 0 300 120"><rect x="30" y="35" width="55" height="50" rx="10" fill="#8b5cf6"/><rect x="120" y="35" width="55" height="50" rx="10" fill="#ec4899"/><rect x="210" y="35" width="55" height="50" rx="10" fill="#06b6d4"/><text x="57" y="66" class="box-label" text-anchor="middle">Q5</text><text x="147" y="66" class="box-label" text-anchor="middle">Q1</text><text x="237" y="66" class="box-label" text-anchor="middle">Q3</text><text x="90" y="112" class="hint">jamais deux fois la même série 🎲</text></svg>'
  },
  {
    emoji: '🔔', title: 'Et on te rappelle à l’heure !',
    text: 'L’app te prévient (si tu l’autorises) quand c’est l’heure de réviser. Tu choisis la fréquence dans ⚙️ Réglages.',
    svg: '<svg viewBox="0 0 300 120"><circle cx="150" cy="55" r="36" fill="#8b5cf6" opacity="0.35"/><text x="150" y="70" style="font-size:42px" text-anchor="middle">🔔</text><text x="150" y="112" class="hint" text-anchor="middle">« C’est l’heure de réviser ! »</text></svg>'
  }
];

function openExplainer() {
  let page = 0;
  function draw() {
    const p = EXPLAINER_PAGES[page];
    const last = page === EXPLAINER_PAGES.length - 1;
    const ov = openOverlay('');
    ov.innerHTML = '<div class="sheet tuto-card">' +
      '<div class="tuto-dots">' + EXPLAINER_PAGES.map((_, i) => '<i class="' + (i === page ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<div class="big">' + p.emoji + '</div>' +
      '<h2>' + p.title + '</h2>' +
      '<div class="explainer-art">' + p.svg + '</div>' +
      '<p>' + p.text + '</p>' +
      '<div class="btn-row">' +
        '<button class="btn secondary sm" id="ex-close">' + (last ? 'Fermer' : 'Passer') + '</button>' +
        (last ? '<button class="btn good" id="ex-done">C’est compris ! 🎉</button>' : '<button class="btn" id="ex-next">Suivant →</button>') +
      '</div>' +
    '</div>';
    $('#ex-close', ov).addEventListener('click', () => { closeOverlay(); state.explainerSeen = true; save(); });
    const nx = $('#ex-next', ov);
    if (nx) nx.addEventListener('click', () => { page++; draw(); });
    const dn = $('#ex-done', ov);
    if (dn) dn.addEventListener('click', () => { closeOverlay(); state.explainerSeen = true; save(); toast('Tu es prêt·e ! 🚀', 'good'); });
  }
  draw();
}

/* ---------- tutoriel (passable à tout moment) ---------- */

const TUTO_STEPS = [
  { emoji: '👋', title: 'Bienvenue !', text: 'Je vais te guider pour créer ton premier cours et le réviser. Ça prend 1 minute, et tu peux passer à tout moment.', route: 'home' },
  { emoji: '✨', title: '1. Crée une matière', text: 'Touche le bouton <b>＋ Matière</b> (en bas à droite). Tape son nom : si c’est une matière connue, les sous-matières s’ajoutent toutes seules !', route: 'home', target: '#btn-add-subject' },
  { emoji: '📝', title: '2. Décris ton cours', text: 'Dans la matière, écris <b>de quoi parle le cours</b> (ex : « chapitre 4 : la concession »). Choisis sa couleur et son icône 🎨', route: null },
  { emoji: '➕', title: '3. Ajoute au moins 7 questions', text: 'Pour chaque question, choisis son type : <b>QCM</b> 🅰️, <b>QCM multiple</b> ☑️, <b>Vrai/Faux</b> ⚖️ ou <b>Réponse libre</b> ✍️ (espaces et majuscules pardonnés, et les seules fautes d’orthographe sont signalées, pas punies !).', route: null },
  { emoji: '🪜', title: '4. Les 7 compartiments', text: 'Nouvelle question → compartiment <b>1</b>. Réussie → elle <b>monte</b> ⬆️. Ratée → elle <b>retombe au 1er</b> ⬇️. Tu choisis quel compartiment réviser ; les questions dues portent une cloche 🔔.', route: null },
  { emoji: '🎲', title: '5. Révise !', text: 'L’ordre est <b>totalement aléatoire</b> et le <b>type de question</b> t’est rappelé à chaque fois. Les révisions s’ouvrent dès <b>7 questions</b> écrites.', route: null },
  { emoji: '🔔', title: '6. Les rappels', text: 'Dans <b>⚙️ Réglages</b>, autorise les notifications et choisis la fréquence : chaque jour à une heure précise, ou toutes les X heures.', route: 'settings' },
  { emoji: '🚀', title: 'À toi de jouer !', text: 'Crée ta première matière, ajoute 7 questions… et grimpe jusqu’au compartiment 7 ! Bonne révision 💪', route: 'home' }
];

function startTutorial() {
  tutorial = { step: 0 };
  drawTutorialStep();
}

function drawTutorialStep() {
  const step = TUTO_STEPS[tutorial.step];
  if (step.route) go(step.route, undefined);
  closeOverlay();

  const total = TUTO_STEPS.length;
  const targetEl = step.target ? $(step.target) : null;
  if (targetEl) targetEl.classList.add('tuto-spot');

  const ov = openOverlay('');
  ov.innerHTML = '<div class="sheet tuto-card">' +
    '<div class="tuto-dots">' + TUTO_STEPS.map((_, i) => '<i class="' + (i <= tutorial.step ? 'on' : '') + '"></i>').join('') + '</div>' +
    '<div class="step-n">Tutoriel — étape ' + (tutorial.step + 1) + '/' + total + '</div>' +
    '<div class="big">' + step.emoji + '</div>' +
    '<h2>' + step.title + '</h2>' +
    '<p class="mt">' + step.text + '</p>' +
    '<div class="btn-row">' +
      '<button class="btn secondary sm" id="t-skip">Passer le tuto ⏭️</button>' +
      '<button class="btn good" id="t-next">' + (tutorial.step === total - 1 ? 'Terminer 🎉' : 'Suivant →') + '</button>' +
    '</div>' +
  '</div>';

  function cleanup() { if (targetEl) targetEl.classList.remove('tuto-spot'); }
  $('#t-skip', ov).addEventListener('click', () => {
    cleanup(); closeOverlay(); finishTutorial();
    toast('Tuto terminé ! Tu pourras le relancer dans ⚙️ Réglages.');
  });
  $('#t-next', ov).addEventListener('click', () => {
    cleanup(); closeOverlay();
    if (tutorial.step >= total - 1) { finishTutorial(); toast('C’est parti ! 🚀', 'good'); }
    else { tutorial.step++; drawTutorialStep(); }
  });
}

function finishTutorial() {
  tutorial = null;
  state.tutorialDone = true;
  save();
}

/* ---------- navigation globale ---------- */

$('#btn-back').addEventListener('click', () => {
  if (route.name === 'quiz' && session) session = null;
  go('home');
});
$('#btn-settings').addEventListener('click', () => go('settings'));
$('#btn-help').addEventListener('click', openExplainer);
$('#btn-add-subject').addEventListener('click', () => openSubjectModal(null));
$('#brand').addEventListener('click', () => { if (!session) go('home'); });

/* ---------- démarrage ---------- */

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* hors ligne indisponible */ });
  });
}

scheduleReminder(true);
render();

if (!state.tutorialDone && state.subjects.length === 0) {
  startTutorial();
} else if (!state.explainerSeen) {
  openExplainer();
}
