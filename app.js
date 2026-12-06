// Repasa · simulador de tests con repaso espaciado (JavaScript sin dependencias)
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const STORAGE_KEY = 'repasa_progress_v1';
const THEME_KEY = 'repasa_theme_v1';
const BANK_KEY = 'repasa_bank_v1';

// ==========================================
// BANCO DE PREGUNTAS: ejemplo incluido o importado por el usuario
// ==========================================
// Formato: [{ id, name, questions: [{ id, unit, category, stem, options[], correct, explanation?, reference? }] }]
function validateBank(bank) {
  if (!Array.isArray(bank) || bank.length === 0) throw new Error('El archivo debe contener una lista de asignaturas.');
  const ids = new Set();
  bank.forEach((s, si) => {
    if (!s || typeof s.name !== 'string' || !Array.isArray(s.questions) || s.questions.length === 0)
      throw new Error(`Asignatura ${si + 1}: necesita "name" y una lista "questions" no vacía.`);
    s.id = /^[\w.-]+$/.test(String(s.id || '')) ? String(s.id) : 'subj_' + (si + 1);
    s.questions.forEach((q, qi) => {
      const where = `${s.name}, pregunta ${qi + 1}`;
      if (!q || typeof q.stem !== 'string' || !q.stem.trim()) throw new Error(`${where}: falta el enunciado ("stem").`);
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > LETTERS.length)
        throw new Error(`${where}: "options" debe tener entre 2 y ${LETTERS.length} opciones.`);
      if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length)
        throw new Error(`${where}: "correct" debe ser la posición (empezando en 0) de la opción correcta.`);
      q.id = q.id ? String(q.id) : `${s.id}_q${qi + 1}`;
      if (!/^[\w.-]+$/.test(q.id)) throw new Error(`${where}: el id solo puede tener letras, números, "_", "." o "-".`);
      if (ids.has(q.id)) throw new Error(`${where}: el id "${q.id}" está repetido.`);
      ids.add(q.id);
      q.unit = q.unit ? String(q.unit) : 'General';
      q.category = q.category ? String(q.category) : 'General';
      q.explanation = q.explanation || '';
      q.reference = q.reference || q.unit;
    });
  });
  return bank;
}

function loadBank() {
  try {
    const saved = localStorage.getItem(BANK_KEY);
    if (saved) return { bank: validateBank(JSON.parse(saved)), custom: true };
  } catch (e) {
    console.warn('Banco guardado no válido, se usa el de ejemplo:', e);
  }
  return { bank: validateBank(structuredClone(window.DEMO_BANK)), custom: false };
}

const { bank: SUBJECTS, custom: IS_CUSTOM_BANK } = loadBank();

function importBankFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  file.text().then(text => {
    const bank = validateBank(JSON.parse(text));
    localStorage.setItem(BANK_KEY, JSON.stringify(bank));
    location.reload();
  }).catch(err => {
    alert('No se pudo importar el banco: ' + err.message);
  }).finally(() => { event.target.value = ''; });
}

function resetToDemoBank() {
  if (!confirm('¿Volver al banco de ejemplo? Tu banco importado se quitará de este navegador (tu progreso se conserva).')) return;
  localStorage.removeItem(BANK_KEY);
  location.reload();
}

// Unidades presentes en una asignatura, en orden natural ("Unidad 2" antes que "Unidad 10")
function unitsOf(subj) {
  return [...new Set(subj.questions.map(q => q.unit))]
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
}
function shortUnit(u) {
  return u.replace(/^Unidad\s*/i, 'U');
}


const SUBJECT_STYLES = [
  { icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>', accent: '#FF6B57', soft: 'rgba(255,107,87,0.16)' },
  { icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>', accent: '#2E9CEB', soft: 'rgba(46,156,235,0.16)' },
  { icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-6 9 6"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>', accent: '#F0A21A', soft: 'rgba(240,162,26,0.18)' },
  { icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M15.5 14.2c3.3-.4 6 1.6 6 4.8"/></svg>', accent: '#E2457A', soft: 'rgba(226,69,122,0.16)' },
];

// Formato del simulacro de examen: 40 preguntas en 90 minutos
const SIM_QUESTIONS = 40;
const SIM_SECONDS = 90 * 60;
const SECONDS_PER_Q = SIM_SECONDS / SIM_QUESTIONS; // 135 s = 2 min 15 s
// Intervalos de repaso (días) según aciertos seguidos: 0, 1, 3, 7, 14
const REVIEW_DAYS = [0, 1, 3, 7, 14];
const DAY_MS = 24 * 60 * 60 * 1000;

// Progress state: { [qId]: { ok, err, last: 'ok'|'err', flagged, streak, ts, reported } }
let progress = {};
try {
  progress = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
} catch(e) { progress = {}; }

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch(e) {}
}

// Fusiona un progreso externo con el actual sin perder nada (máximos y lo más reciente)
function mergeProgress(incoming) {
  Object.keys(incoming).forEach(qid => {
    const inc = incoming[qid];
    if (!inc || typeof inc !== 'object') return;
    const cur = progress[qid] || { ok: 0, err: 0, last: null, flagged: false };
    const newer = (inc.ts || 0) >= (cur.ts || 0) ? inc : cur;
    const merged = {
      ok: Math.max(cur.ok || 0, inc.ok || 0),
      err: Math.max(cur.err || 0, inc.err || 0),
      last: newer.last || inc.last || cur.last || null,
      flagged: !!(inc.flagged || cur.flagged)
    };
    if (newer.streak !== undefined) merged.streak = newer.streak;
    if (inc.ts || cur.ts) merged.ts = Math.max(inc.ts || 0, cur.ts || 0);
    if (inc.reported || cur.reported) merged.reported = inc.reported || cur.reported;
    progress[qid] = merged;
  });
}


function getQStat(qid) {
  const st = progress[qid] || { ok: 0, err: 0, last: null, flagged: false };
  if (st.streak === undefined) st.streak = st.last === 'ok' ? 1 : 0;
  if (st.ts === undefined) st.ts = 0;
  return st;
}

function recordAnswer(qid, isCorrect) {
  const st = getQStat(qid);
  if (isCorrect) { st.ok++; st.last = 'ok'; st.streak = (st.streak || 0) + 1; }
  else { st.err++; st.last = 'err'; st.streak = 0; }
  st.ts = Date.now();
  progress[qid] = st;
  saveProgress();
}

// Repetición espaciada: prioridad de repaso (más alto = antes)
function isDue(st) {
  if (st.last === null) return false;
  if (st.last === 'err') return true;
  const days = REVIEW_DAYS[Math.min(st.streak || 1, REVIEW_DAYS.length - 1)];
  return !st.ts || (Date.now() - st.ts) >= days * DAY_MS;
}
function reviewPriority(q) {
  const st = getQStat(q.id);
  if (st.last === 'err') return 3000 + st.err * 10 - st.ok;     // falladas: primero las más falladas
  if (st.last === null) return 1000;                            // nuevas
  if (isDue(st)) return 2000 + Math.min(999, (Date.now() - st.ts) / DAY_MS); // toca repasar
  return 0 - (st.streak || 0);                                   // dominadas y recientes: al final
}
function countDue(qs) {
  return qs.filter(q => { const st = getQStat(q.id); return st.last !== null && isDue(st); }).length;
}

function toggleFlagById(qid) {
  const st = getQStat(qid);
  st.flagged = !st.flagged;
  progress[qid] = st;
  saveProgress();
  return st.flagged;
}

// Theme
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  document.getElementById('themeBtn').textContent = t === 'dark' ? 'Modo claro' : 'Modo oscuro';
  localStorage.setItem(THEME_KEY, t);
}
applyTheme(localStorage.getItem(THEME_KEY) || 'light');
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}

// Views
function showView(id) {
  if (id !== 'view-quiz') document.title = 'Repasa · Simulador de tests';
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.getElementById('btnHomeNav').style.display = id === 'view-home' ? 'none' : 'inline-flex';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome() {
  stopTimer();
  renderHome();
  showView('view-home');
}

function getSubject(id) {
  return SUBJECTS.find(s => s.id === id);
}

// ==========================================
// VIEW 1: HOME
// ==========================================
function renderHome() {
  let totalQ = 0, masteredQ = 0, failedQ = 0, totalHits = 0, totalTries = 0, totalDue = 0;

  const grid = document.getElementById('subjectsGrid');
  grid.innerHTML = '';

  SUBJECTS.forEach((subj, idx) => {
    const stStyle = SUBJECT_STYLES[idx % SUBJECT_STYLES.length];
    const qs = subj.questions;
    let sMastered = 0, sFailed = 0, sHits = 0, sTries = 0;
    const uCounts = {};

    qs.forEach(q => {
      uCounts[q.unit] = (uCounts[q.unit] || 0) + 1;
      const st = getQStat(q.id);
      if (st.last === 'ok') sMastered++;
      if (st.last === 'err') sFailed++;
      sHits += st.ok;
      sTries += st.ok + st.err;
    });

    const sDue = countDue(qs);
    totalDue += sDue;
    totalQ += qs.length;
    masteredQ += sMastered;
    failedQ += sFailed;
    totalHits += sHits;
    totalTries += sTries;

    const pct = qs.length ? Math.round((sMastered / qs.length) * 100) : 0;
    const acc = sTries ? Math.round((sHits / sTries) * 100) : null;

    const card = document.createElement('div');
    card.className = 'card subj-card';
    card.style.setProperty('--accent', stStyle.accent);
    card.style.setProperty('--accent-soft', stStyle.soft);
    card.innerHTML = `
      <div>
        <div class="subj-header">
          <div class="subj-icon">${stStyle.icon}</div>
          <div>
            <div class="subj-title">${escapeHtml(subj.name)}</div>
            <div class="subj-meta">${qs.length} preguntas · ${unitsOf(subj).length} unidades</div>
          </div>
        </div>

        <div class="pill-row" style="margin-top:14px;">
          ${unitsOf(subj).map(u => `<span class="badge">${escapeHtml(shortUnit(u))}: ${uCounts[u]}</span>`).join('')}
          ${sFailed > 0 ? `<span class="badge badge-danger">✗ ${sFailed} falladas</span>` : ''}
          ${sDue > 0 ? `<span class="badge badge-warning">${sDue} para repasar</span>` : ''}
          ${acc !== null ? `<span class="badge badge-success">${acc}% acierto</span>` : ''}
        </div>

        <div class="progress-wrap" style="margin-top:14px;">
          <div class="progress-top">
            <span>Dominio: ${sMastered} / ${qs.length}</span>
            <span>${pct}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${pct}%;"></div>
          </div>
        </div>
      </div>

      <div class="subj-actions">
        <button class="btn btn-primary" onclick="openConfig('${subj.id}')">Practicar</button>
        <button class="btn btn-secondary" onclick="openBank('${subj.id}')">Banco</button>
        <button class="btn btn-secondary" onclick="openStats('${subj.id}')">Estadísticas</button>
      </div>
    `;
    grid.appendChild(card);
  });

  const gPct = totalQ ? Math.round((masteredQ / totalQ) * 100) : 0;
  const gAcc = totalTries ? Math.round((totalHits / totalTries) * 100) + '%' : '—';

  document.getElementById('globalStats').innerHTML = `
    <div class="hero-stat"><div class="val">${totalQ}</div><div class="lbl">Preguntas Únicas</div></div>
    <div class="hero-stat"><div class="val">${masteredQ} (${gPct}%)</div><div class="lbl">Dominadas</div></div>
    <div class="hero-stat"><div class="val">${gAcc}</div><div class="lbl">Precisión Global</div></div>
    <div class="hero-stat"><div class="val">${totalDue}</div><div class="lbl">Para repasar hoy</div></div>
  `;
}

// ==========================================
// VIEW 2: CONFIGURATOR
// ==========================================
let currentSubjectId = null;
let cfg = {
  units: new Set(),
  categories: new Set(),
  filter: 'all',
  mode: 'study',
  penalty: 0,
  time: 0,
  count: 20
};

function openConfig(subjId) {
  currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('configSubjTitle').textContent = subj.name;

  cfg.units = new Set(unitsOf(subj));
  const allCats = [...new Set(subj.questions.map(q => q.category))];
  cfg.categories = new Set(allCats);
  cfg.filter = 'all';

  // Render Unit chips
  const uWrap = document.getElementById('cfgUnits');
  uWrap.innerHTML = '';
  unitsOf(subj).forEach(u => {
    const cnt = subj.questions.filter(q => q.unit === u).length;
    const el = document.createElement('div');
    el.className = 'chip selected';
    el.textContent = `${u} (${cnt})`;
    el.onclick = () => {
      if (cfg.units.has(u)) {
        if (cfg.units.size > 1) cfg.units.delete(u);
      } else {
        cfg.units.add(u);
      }
      el.classList.toggle('selected', cfg.units.has(u));
      updateConfigSummary();
    };
    uWrap.appendChild(el);
  });

  // Render Category chips
  const cGroup = document.getElementById('cfgCatGroup');
  const cWrap = document.getElementById('cfgCategories');
  cWrap.innerHTML = '';
  cGroup.dataset.hidden = allCats.length > 1 ? '0' : '1';
  if (allCats.length > 1) {
    cGroup.style.display = 'block';
    allCats.forEach(cat => {
      const cnt = subj.questions.filter(q => q.category === cat).length;
      const el = document.createElement('div');
      el.className = 'chip selected';
      el.textContent = `${cat} (${cnt})`;
      el.onclick = () => {
        if (cfg.categories.has(cat)) {
          if (cfg.categories.size > 1) cfg.categories.delete(cat);
        } else {
          cfg.categories.add(cat);
        }
        el.classList.toggle('selected', cfg.categories.has(cat));
        updateConfigSummary();
      };
      cWrap.appendChild(el);
    });
  } else {
    cGroup.style.display = 'none';
  }

  setCfgFilter('all');
  setCfgMode(cfg.mode);
  updateConfigSummary();
  showView('view-config');
}

function setCfgFilter(val) {
  cfg.filter = val;
  document.querySelectorAll('#cfgFilter .chip').forEach(c => c.classList.toggle('selected', c.dataset.val === val));
  document.getElementById('smartHint').classList.toggle('show', val === 'smart');
  updateConfigSummary();
}
function setCfgMode(mode) {
  cfg.mode = mode;
  document.getElementById('modeStudy').classList.toggle('selected', mode === 'study');
  document.getElementById('modeExam').classList.toggle('selected', mode === 'exam');
  document.getElementById('modeSim').classList.toggle('selected', mode === 'sim');
  document.getElementById('examOptionsBox').style.display = mode === 'exam' ? 'block' : 'none';
  // El simulacro oficial usa siempre todo el banco de las unidades elegidas
  const isSim = mode === 'sim';
  ['cfgCountGroup', 'cfgCatGroup'].forEach(id => {
    const el = document.getElementById(id);
    if (id === 'cfgCatGroup' && el.dataset.hidden === '1') { el.style.display = 'none'; return; }
    el.style.display = isSim ? 'none' : 'block';
  });
  document.getElementById('cfgFilter').closest('.form-group').style.display = isSim ? 'none' : 'block';
  updateConfigSummary();
}
function setCfgTime(val) {
  cfg.time = val;
  document.querySelectorAll('#cfgTime .chip').forEach(c => c.classList.toggle('selected', c.dataset.val === String(val)));
  updateConfigSummary();
}
function setCfgPenalty(val) {
  cfg.penalty = val;
  document.querySelectorAll('#cfgPenalty .chip').forEach(c => c.classList.toggle('selected', parseFloat(c.dataset.val) === val));
  updateConfigSummary();
}
function setCfgCount(val) {
  cfg.count = val;
  document.querySelectorAll('#cfgCount .chip').forEach(c => c.classList.toggle('selected', parseInt(c.dataset.val) === val));
  updateConfigSummary();
}

function getFilteredPool() {
  const subj = getSubject(currentSubjectId);
  const isSim = cfg.mode === 'sim';
  return subj.questions.filter(q => {
    if (!cfg.units.has(q.unit)) return false;
    if (isSim) return true;
    if (cfg.categories.size > 0 && !cfg.categories.has(q.category)) return false;
    const st = getQStat(q.id);
    if (cfg.filter === 'unseen') return st.last === null;
    if (cfg.filter === 'failed') return st.last === 'err';
    if (cfg.filter === 'unmastered') return st.last !== 'ok';
    if (cfg.filter === 'flagged') return !!st.flagged;
    return true;
  });
}

function getQuestionCount() {
  return cfg.mode === 'sim' ? SIM_QUESTIONS : cfg.count;
}

function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0');
}

function getTimeLimit(n) {
  if (cfg.mode === 'sim') return Math.round(SECONDS_PER_Q * n);
  if (cfg.mode === 'exam' && cfg.time === 'real') return Math.round(SECONDS_PER_Q * n);
  return 0;
}

function updateConfigSummary() {
  const pool = getFilteredPool();
  const actualCount = Math.min(pool.length, getQuestionCount());
  document.getElementById('cfgAvailCount').textContent = actualCount;
  document.getElementById('cfgAvailSub').textContent = `de ${pool.length} disponibles con estos filtros`;
  document.getElementById('btnStartQuiz').disabled = actualCount === 0;

  const pen = cfg.mode === 'exam' ? cfg.penalty : 0;
  const penText = pen === 0 ? 'Sin penalización' : `-${pen.toFixed(2)} por fallo`;
  const modeText = { study: 'Estudio', exam: 'Examen', sim: 'Simulacro oficial' }[cfg.mode];
  const limit = getTimeLimit(actualCount);
  const filterText = { all: 'Todas', smart: 'Repaso inteligente', unseen: 'Sin ver', unmastered: 'No dominadas', failed: 'Falladas', flagged: 'Marcadas' }[cfg.filter];
  document.getElementById('cfgSummaryList').innerHTML = `
    <li><span>Unidades</span><strong>${[...cfg.units].map(u => escapeHtml(shortUnit(u))).join(', ')}</strong></li>
    <li><span>Modo</span><strong>${modeText}</strong></li>
    ${cfg.mode !== 'sim' ? `<li><span>Selección</span><strong>${filterText}</strong></li>` : ''}
    ${cfg.mode !== 'study' ? `<li><span>Penalización</span><strong>${penText}</strong></li>` : ''}
    ${cfg.mode !== 'study' ? `<li><span>Tiempo</span><strong>${limit ? fmtTime(limit) : 'Sin límite'}</strong></li>` : ''}
    <li><span>Preguntas</span><strong>${actualCount}</strong></li>
  `;
}

// ==========================================
// VIEW 3: QUIZ RUNNER
// ==========================================
let session = null;
let timerInterval = null;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function startQuiz(customQuestions = null) {
  const subj = getSubject(currentSubjectId);
  const shuffleQ = document.getElementById('chkShuffleQ').checked;
  const shuffleOpts = document.getElementById('chkShuffleOpts').checked;

  const isSim = cfg.mode === 'sim' && !customQuestions;
  let pool = customQuestions ? customQuestions.slice() : getFilteredPool();
  if (!customQuestions && cfg.filter === 'smart' && !isSim) {
    // Repaso inteligente: se cogen las de mayor prioridad (desempate aleatorio) y luego se barajan
    pool = shuffle(pool).sort((a, b) => reviewPriority(b) - reviewPriority(a)).slice(0, cfg.count);
    if (shuffleQ) pool = shuffle(pool);
  } else {
    if (shuffleQ || isSim) pool = shuffle(pool);
    if (!customQuestions) pool = pool.slice(0, getQuestionCount());
  }
  if (pool.length === 0) return;

  const items = pool.map(q => {
    let optOrder = q.options.map((text, origIdx) => ({ text, isCorrect: origIdx === q.correct }));
    if (shuffleOpts || isSim) optOrder = shuffle(optOrder);
    return {
      q,
      options: optOrder,
      selectedIdx: null,
      locked: false
    };
  });

  const mode = customQuestions && cfg.mode === 'sim' ? 'exam' : cfg.mode;
  session = {
    subjId: subj.id,
    subjName: subj.name,
    mode,
    isSim,
    penalty: mode === 'exam' ? cfg.penalty : 0,
    timeLimit: customQuestions ? 0 : getTimeLimit(items.length),
    items,
    idx: 0,
    startTime: Date.now(),
    elapsedSec: 0
  };

  document.getElementById('quizSubjLabel').textContent = subj.name;
  startTimer();
  renderQuizQuestion();
  showView('view-quiz');
}

function startTimer() {
  stopTimer();
  const pill = document.getElementById('quizTimer');
  const update = () => {
    if (!session) return;
    session.elapsedSec = Math.floor((Date.now() - session.startTime) / 1000);
    if (session.timeLimit) {
      const left = session.timeLimit - session.elapsedSec;
      pill.textContent = `Quedan ${fmtTime(left)}`;
      pill.className = 'timer-pill countdown' + (left <= 300 ? ' urgent' : '');
      document.title = `${fmtTime(left)} · Repasa`;
      if (left <= 0) {
        session.elapsedSec = session.timeLimit;
        finishQuiz(true);
      }
    } else {
      pill.textContent = `${fmtTime(session.elapsedSec)}`;
      pill.className = 'timer-pill';
    }
  };
  update();
  timerInterval = setInterval(update, 1000);
}
function stopTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}

function renderQuizQuestion() {
  const item = session.items[session.idx];
  const total = session.items.length;

  document.getElementById('quizProgressLabel').textContent = `${session.idx + 1} / ${total}`;
  document.getElementById('quizProgressBar').style.width = `${((session.idx + 1) / total) * 100}%`;
  document.getElementById('qUnitBadge').textContent = item.q.unit;
  document.getElementById('qCatBadge').textContent = item.q.category;
  document.getElementById('qStem').textContent = `${session.idx + 1}. ${item.q.stem}`;

  const qst = getQStat(item.q.id);
  const isFlagged = qst.flagged;
  const btnFlag = document.getElementById('btnFlagQ');
  btnFlag.textContent = isFlagged ? '★ Marcada' : '☆ Marcar duda';
  btnFlag.style.borderColor = isFlagged ? 'var(--warning)' : '';
  const btnRep = document.getElementById('btnReportQ');
  btnRep.textContent = qst.reported ? 'Aviso guardado' : 'Avisar de error';
  btnRep.style.borderColor = qst.reported ? 'var(--warning)' : '';

  const optsWrap = document.getElementById('qOptions');
  optsWrap.innerHTML = '';

  item.options.forEach((opt, oIdx) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    if (session.mode === 'study' && item.locked) {
      btn.disabled = true;
      if (opt.isCorrect) btn.classList.add('correct');
      else if (item.selectedIdx === oIdx) btn.classList.add('wrong');
    } else if (item.selectedIdx === oIdx) {
      btn.classList.add('selected');
    }

    btn.innerHTML = `<span class="opt-letter">${LETTERS[oIdx]}</span><span>${escapeHtml(opt.text)}</span>`;
    btn.onclick = () => selectOption(oIdx);
    optsWrap.appendChild(btn);
  });

  // Feedback box (Study mode)
  const fb = document.getElementById('qFeedback');
  const fbTitle = document.getElementById('qFeedbackTitle');
  const fbBody = document.getElementById('qFeedbackBody');
  const fbExp = document.getElementById('qFeedbackExp');

  if (session.mode === 'study' && item.locked) {
    const chosen = item.options[item.selectedIdx];
    const corrIdx = item.options.findIndex(o => o.isCorrect);
    fb.className = 'feedback-box show ' + (chosen.isCorrect ? 'ok' : 'err');
    fbTitle.textContent = chosen.isCorrect ? '✓ ¡Respuesta correcta!' : '✗ Respuesta incorrecta';
    fbBody.innerHTML = chosen.isCorrect
      ? 'Bien hecho, pregunta dominada.'
      : `La opción correcta es <strong>${LETTERS[corrIdx]}) ${escapeHtml(item.options[corrIdx].text)}</strong>`;
    if (item.q.explanation) {
      const refStr = item.q.reference ? `<strong>${escapeHtml(item.q.reference)}:</strong> ` : '<strong>Justificación:</strong> ';
      fbExp.innerHTML = refStr + escapeHtml(item.q.explanation);
      fbExp.style.display = 'block';
    } else {
      fbExp.style.display = 'none';
    }
  } else {
    fb.className = 'feedback-box';
  }

  document.getElementById('btnPrevQ').disabled = session.idx === 0;
  const isLast = session.idx === total - 1;
  document.getElementById('btnNextQ').style.display = isLast ? 'none' : 'inline-flex';
  document.getElementById('btnFinishQuiz').style.display = isLast ? 'inline-flex' : 'none';

  renderQuizMap();
}

function selectOption(oIdx) {
  const item = session.items[session.idx];
  if (session.mode === 'study' && item.locked) return;

  item.selectedIdx = oIdx;
  if (session.mode === 'study') {
    item.locked = true;
    const isOk = item.options[oIdx].isCorrect;
    recordAnswer(item.q.id, isOk);
  }
  renderQuizQuestion();
}

function toggleFlagCurrent() {
  if (!session) return;
  toggleFlagById(session.items[session.idx].q.id);
  renderQuizQuestion();
}

// Avisos de preguntas con posibles errores: se guardan con el progreso
// y se pueden copiar para enviárselos a quien mantenga el banco.
function reportQuestion(qid) {
  const st = getQStat(qid);
  if (st.reported) {
    if (!confirm('Esta pregunta ya tiene un aviso:\n\n"' + st.reported + '"\n\n¿Quieres quitar el aviso?')) return false;
    delete st.reported;
  } else {
    const note = prompt('¿Qué crees que está mal en esta pregunta? (opción correcta dudosa, texto cortado, errata…)', '');
    if (note === null) return false;
    st.reported = note.trim() || 'Posible error';
  }
  progress[qid] = st;
  saveProgress();
  return true;
}
function reportCurrent() {
  if (!session) return;
  if (reportQuestion(session.items[session.idx].q.id)) renderQuizQuestion();
}
function copyReports() {
  const lines = [];
  SUBJECTS.forEach(s => s.questions.forEach(q => {
    const st = getQStat(q.id);
    if (st.reported) lines.push(`[${q.id}] ${s.name} · ${q.unit} · ${q.category}\n${q.stem}\nAviso: ${st.reported}`);
  }));
  if (!lines.length) { alert('No hay avisos de error guardados.'); return; }
  const text = 'Avisos de preguntas del simulador\n\n' + lines.join('\n\n');
  const done = () => alert(`✓ Copiados ${lines.length} aviso(s). Pégalos en un mensaje para enviarlos.`);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => prompt('Copia este texto:', text));
  } else {
    prompt('Copia este texto:', text);
  }
}

function prevQuestion() {
  if (session && session.idx > 0) {
    session.idx--;
    renderQuizQuestion();
  }
}
function nextQuestion() {
  if (session && session.idx < session.items.length - 1) {
    session.idx++;
    renderQuizQuestion();
  }
}

function renderQuizMap() {
  const grid = document.getElementById('qMapGrid');
  grid.innerHTML = '';
  let answered = 0;
  session.items.forEach((it, i) => {
    if (it.selectedIdx !== null) answered++;
    const dot = document.createElement('button');
    dot.className = 'q-dot';
    if (i === session.idx) dot.classList.add('current');
    if (getQStat(it.q.id).flagged) dot.classList.add('flagged');

    if (session.mode === 'study' && it.locked) {
      dot.classList.add(it.options[it.selectedIdx].isCorrect ? 'ok' : 'err');
    } else if (it.selectedIdx !== null) {
      dot.classList.add('answered');
    }
    dot.textContent = i + 1;
    dot.onclick = () => { session.idx = i; renderQuizQuestion(); };
    grid.appendChild(dot);
  });
  document.getElementById('mapAnsweredInfo').textContent = `${answered}/${session.items.length}`;
}

function confirmExitQuiz() {
  if (confirm('¿Seguro que quieres salir del test actual?')) {
    goHome();
  }
}

// ==========================================
// VIEW 4: RESULTS
// ==========================================
function finishQuiz(timeUp = false) {
  if (!session) return;
  const unanswered = session.items.filter(it => it.selectedIdx === null).length;
  if (!timeUp && session.mode !== 'study' && unanswered > 0) {
    if (!confirm(`Tienes ${unanswered} pregunta(s) sin contestar. ¿Quieres entregar y corregir el examen ahora?`)) {
      return;
    }
  }
  stopTimer();
  if (timeUp) alert('Se ha acabado el tiempo. El examen se ha entregado automáticamente.');

  // Save exam answers to progress if exam mode
  let ok = 0, err = 0, skip = 0;
  const unitStats = {};

  session.items.forEach(it => {
    const u = it.q.unit;
    if (!unitStats[u]) unitStats[u] = { ok: 0, total: 0 };
    unitStats[u].total++;

    if (it.selectedIdx === null) {
      skip++;
    } else {
      const isOk = it.options[it.selectedIdx].isCorrect;
      if (isOk) { ok++; unitStats[u].ok++; }
      else err++;
      if (session.mode !== 'study') {
        recordAnswer(it.q.id, isOk);
      }
    }
  });

  const total = session.items.length;
  const rawScore = Math.max(0, ok - err * session.penalty);
  const grade10 = total ? (rawScore / total) * 10 : 0;
  const pct = Math.round((grade10 / 10) * 100);
  const passed = grade10 >= 5;

  const ring = document.getElementById('resRing');
  ring.style.setProperty('--pct', pct);
  ring.style.setProperty('--ring-color', passed ? 'var(--success)' : 'var(--danger)');
  document.getElementById('resGrade').textContent = grade10.toFixed(2);

  const passBadge = document.getElementById('resPassBadge');
  passBadge.className = 'badge ' + (passed ? 'badge-success' : 'badge-danger');
  passBadge.textContent = passed ? 'APROBADO' : 'NECESITA REPASO';

  document.getElementById('resTimeBadge').textContent = `Tiempo: ${fmtTime(session.elapsedSec)}` + (session.timeLimit ? ` de ${fmtTime(session.timeLimit)}` : '');
  const modeName = session.isSim ? 'Simulacro oficial (40 preguntas · 90 min)' : (session.mode === 'exam' ? 'Modo Examen' : 'Modo Estudio');
  document.getElementById('resSubj').textContent = `${session.subjName} · ${modeName}`;
  document.getElementById('resOkCount').textContent = `✓ ${ok} aciertos`;
  document.getElementById('resErrCount').textContent = `✗ ${err} fallos`;
  document.getElementById('resSkipCount').textContent = `${skip} sin contestar`;

  // Unit breakdown
  const ub = document.getElementById('resUnitBreakdown');
  ub.innerHTML = '';
  Object.keys(unitStats).sort().forEach(u => {
    const us = unitStats[u];
    const upct = Math.round((us.ok / us.total) * 100);
    const box = document.createElement('div');
    box.className = 'unit-box';
    box.innerHTML = `<div class="u-title">${u}</div><div class="u-val">${us.ok}/${us.total} <span style="font-size:0.85rem;color:var(--text-muted)">(${upct}%)</span></div>`;
    ub.appendChild(box);
  });

  document.getElementById('btnRetryWrong').style.display = (err + skip) > 0 ? 'inline-flex' : 'none';
  renderReview('all');
  showView('view-results');
}

function renderReview(filter) {
  document.querySelectorAll('#revFilterChips .chip').forEach(c => c.classList.toggle('selected', c.dataset.val === filter));
  const wrap = document.getElementById('reviewContainer');
  wrap.innerHTML = '';

  let shown = 0;
  session.items.forEach((it, idx) => {
    const isSkip = it.selectedIdx === null;
    const isOk = !isSkip && it.options[it.selectedIdx].isCorrect;
    if (filter === 'wrong' && isOk) return;
    if (filter === 'correct' && !isOk) return;
    shown++;

    const corrIdx = it.options.findIndex(o => o.isCorrect);
    const div = document.createElement('div');
    div.className = 'review-item ' + (isOk ? 'rev-ok' : (isSkip ? 'rev-skip' : 'rev-err'));

    let optsHtml = it.options.map((opt, oi) => {
      let cls = 'bank-opt';
      let icon = '';
      if (opt.isCorrect) { cls += ' is-correct'; icon = ' ✓'; }
      else if (it.selectedIdx === oi) { cls += '" style="background:var(--danger-soft);border:1px solid var(--danger-border);'; icon = ' ✗ (Tu respuesta)'; }
      return `<div class="${cls}"><strong>${LETTERS[oi]})</strong> ${escapeHtml(opt.text)}${icon}</div>`;
    }).join('');

    let expHtml = it.q.explanation
      ? `<div class="feedback-exp" style="margin-top:10px;"><strong>${escapeHtml(it.q.reference || 'Justificación')}:</strong> ${escapeHtml(it.q.explanation)}</div>`
      : '';

    div.innerHTML = `
      <div class="pill-row" style="margin-bottom:8px;">
        <span class="badge badge-accent">${escapeHtml(it.q.unit)}</span>
        <span class="badge">${escapeHtml(it.q.category)}</span>
        <span class="badge ${isOk ? 'badge-success' : (isSkip ? 'badge-warning' : 'badge-danger')}">${isOk ? 'Correcta' : (isSkip ? 'Sin contestar' : 'Incorrecta')}</span>
      </div>
      <div style="font-weight:600; margin-bottom:10px;">${idx + 1}. ${escapeHtml(it.q.stem)}</div>
      ${optsHtml}
      ${expHtml}
    `;
    wrap.appendChild(div);
  });

  if (shown === 0) {
    wrap.innerHTML = `<div class="card" style="text-align:center; color:var(--text-muted);">No hay preguntas en este filtro.</div>`;
  }
}

function retryWrongQuestions() {
  if (!session) return;
  const wrongQs = session.items
    .filter(it => it.selectedIdx === null || !it.options[it.selectedIdx].isCorrect)
    .map(it => it.q);
  if (wrongQs.length > 0) startQuiz(wrongQs);
}

// ==========================================
// VIEW 5: BANK BROWSER
// ==========================================
let bankHideAnswers = false;

function openBank(subjId) {
  currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('bankSubjTitle').textContent = subj.name;
  document.getElementById('bankSearch').value = '';
  document.getElementById('bankUnitSel').value = 'all';
  document.getElementById('bankStatusSel').value = 'all';

  const catSel = document.getElementById('bankCatSel');
  const cats = [...new Set(subj.questions.map(q => q.category))];
  catSel.innerHTML = '<option value="all">Todos los tipos</option>' + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  document.getElementById('bankUnitSel').innerHTML = '<option value="all">Todas las unidades</option>' +
    unitsOf(subj).map(u => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join('');

  bankHideAnswers = false;
  document.getElementById('btnToggleBankAns').textContent = 'Ocultar respuestas';
  renderBank();
  showView('view-bank');
}

function toggleBankAnswers() {
  bankHideAnswers = !bankHideAnswers;
  document.getElementById('btnToggleBankAns').textContent = bankHideAnswers ? 'Mostrar respuestas' : 'Ocultar respuestas';
  document.querySelectorAll('.bank-card').forEach(c => c.classList.toggle('hide-answers', bankHideAnswers));
}

function renderBank() {
  const subj = getSubject(currentSubjectId);
  const query = document.getElementById('bankSearch').value.trim().toLowerCase();
  const unitF = document.getElementById('bankUnitSel').value;
  const catF = document.getElementById('bankCatSel').value;
  const statF = document.getElementById('bankStatusSel').value;

  const filtered = subj.questions.filter(q => {
    if (unitF !== 'all' && q.unit !== unitF) return false;
    if (catF !== 'all' && q.category !== catF) return false;
    const st = getQStat(q.id);
    if (statF === 'failed' && st.last !== 'err') return false;
    if (statF === 'mastered' && st.last !== 'ok') return false;
    if (statF === 'unseen' && st.last !== null) return false;
    if (statF === 'flagged' && !st.flagged) return false;
    if (statF === 'reported' && !st.reported) return false;
    if (query) {
      const hay = (q.stem + ' ' + q.options.join(' ') + ' ' + (q.explanation || '')).toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const nRep = subj.questions.filter(q => getQStat(q.id).reported).length;
  document.getElementById('bankCountLabel').innerHTML = `Mostrando ${filtered.length} de ${subj.questions.length} preguntas únicas` +
    (nRep ? ` · ${nRep} con aviso de error <button class="btn btn-secondary btn-sm" style="margin-left:8px;" onclick="copyReports()">Copiar avisos</button>` : '');
  const list = document.getElementById('bankList');
  list.innerHTML = '';

  filtered.forEach((q, idx) => {
    const st = getQStat(q.id);
    const card = document.createElement('div');
    card.className = 'review-item bank-card' + (bankHideAnswers ? ' hide-answers' : '');

    const optsHtml = q.options.map((opt, oi) =>
      `<div class="bank-opt ${oi === q.correct ? 'is-correct' : ''}"><strong>${LETTERS[oi]})</strong> ${escapeHtml(opt)}${oi === q.correct ? ' ✓' : ''}</div>`
    ).join('');

    const expHtml = q.explanation
      ? `<div class="feedback-exp bank-exp" style="margin-top:10px;"><strong>${escapeHtml(q.reference || 'Justificación')}:</strong> ${escapeHtml(q.explanation)}</div>`
      : '';

    const statusBadge = st.last === 'ok'
      ? '<span class="badge badge-success">✓ Dominada</span>'
      : (st.last === 'err' ? '<span class="badge badge-danger">✗ Fallada</span>' : '<span class="badge">Nueva</span>');

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
        <div class="pill-row">
          <span class="badge badge-accent">${escapeHtml(q.unit)}</span>
          <span class="badge">${escapeHtml(q.category)}</span>
          ${statusBadge}
        </div>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-secondary btn-sm" onclick="if (reportQuestion('${q.id}')) renderBank()">${st.reported ? 'Quitar aviso' : 'Avisar'}</button>
          <button class="btn btn-secondary btn-sm" onclick="this.closest('.bank-card').classList.toggle('hide-answers')">Ver/ocultar</button>
        </div>
      </div>
      <div style="font-weight:600; margin-bottom:10px;">${idx + 1}. ${escapeHtml(q.stem)}</div>
      ${optsHtml}
      ${expHtml}
      ${st.reported ? `<div class="report-note">Tu aviso: ${escapeHtml(st.reported)}</div>` : ''}
    `;
    list.appendChild(card);
  });
}

// ==========================================
// VIEW 6: STATS
// ==========================================
function statColor(p) {
  if (p === null) return 'var(--border)';
  return p >= 70 ? 'var(--success)' : (p >= 50 ? 'var(--warning)' : 'var(--danger)');
}
function statBlock(groups) {
  return Object.keys(groups).map(name => {
    const g = groups[name];
    const acc = g.tries ? Math.round((g.hits / g.tries) * 100) : null;
    return `<div class="stat-row">
      <div><div class="s-name">${escapeHtml(name)}</div>
        <div class="s-sub">${g.seen}/${g.total} vistas · ${g.mastered} dominadas · ${g.failed} falladas</div></div>
      <div class="mini-bar"><div style="width:${acc === null ? 0 : acc}%; background:${statColor(acc)};"></div></div>
      <div class="s-pct" style="color:${statColor(acc)}">${acc === null ? '—' : acc + '%'}</div>
    </div>`;
  }).join('');
}
function openStats(subjId) {
  currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('statsSubjTitle').textContent = subj.name;
  const byUnit = {}, byCat = {};
  subj.questions.forEach(q => {
    const st = getQStat(q.id);
    [[byUnit, q.unit], [byCat, q.category]].forEach(([obj, key]) => {
      const g = obj[key] || (obj[key] = { total: 0, seen: 0, mastered: 0, failed: 0, hits: 0, tries: 0 });
      g.total++;
      if (st.last !== null) g.seen++;
      if (st.last === 'ok') g.mastered++;
      if (st.last === 'err') g.failed++;
      g.hits += st.ok; g.tries += st.ok + st.err;
    });
  });
  const sortedUnits = {};
  Object.keys(byUnit).sort().forEach(k => sortedUnits[k] = byUnit[k]);
  document.getElementById('statsUnits').innerHTML = statBlock(sortedUnits);
  document.getElementById('statsCats').innerHTML = statBlock(byCat);

  const weak = subj.questions
    .map(q => ({ q, st: getQStat(q.id) }))
    .filter(x => x.st.err > 0)
    .sort((a, b) => (b.st.err - b.st.ok) - (a.st.err - a.st.ok) || b.st.err - a.st.err)
    .slice(0, 10);
  document.getElementById('statsWeak').innerHTML = weak.length
    ? weak.map(({ q, st }) => `<div class="weak-item">
        <div class="pill-row" style="margin-bottom:4px;">
          <span class="badge badge-accent">${escapeHtml(q.unit)}</span><span class="badge">${escapeHtml(q.category)}</span>
          <span class="badge badge-danger">✗ ${st.err}</span><span class="badge badge-success">✓ ${st.ok}</span>
        </div>
        <div>${escapeHtml(q.stem)}</div>
        <div style="margin-top:4px; color:var(--success); font-weight:600;">✓ ${escapeHtml(q.options[q.correct])}</div>
      </div>`).join('')
    : '<div style="color:var(--text-muted); font-size:0.88rem;">Todavía no has fallado ninguna pregunta de esta asignatura. ¡Haz algún test para ver aquí tus puntos débiles!</div>';
  showView('view-stats');
}
function startSmartFromStats() {
  openConfig(currentSubjectId);
  setCfgMode('study');
  setCfgFilter('smart');
}

function confirmResetAll() {
  if (confirm('¿Seguro que deseas borrar todo el historial de aciertos, fallos y preguntas marcadas?')) {
    progress = {};
    saveProgress();
    goHome();
  }
}

function exportProgressBackup() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    storageKey: STORAGE_KEY,
    progress
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `progreso_repasa_${d}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importProgressBackup(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      const incoming = parsed && parsed.progress ? parsed.progress : parsed;
      if (!incoming || typeof incoming !== 'object') throw new Error('Formato inválido');
      // Merge incoming with current progress so nothing is lost
      mergeProgress(incoming);
      saveProgress();
      renderHome();
      alert('✓ Progreso importado y fusionado correctamente.');
    } catch (err) {
      alert('✗ No se pudo leer el archivo de progreso: ' + err.message);
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}

function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Keyboard shortcuts during quiz
document.addEventListener('keydown', e => {
  if (!document.getElementById('view-quiz').classList.contains('active') || !session) return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  const key = e.key.toLowerCase();
  const item = session.items[session.idx];
  const maxO = item.options.length;

  if (['1','2','3','4','5'].includes(key)) {
    const oi = parseInt(key) - 1;
    if (oi < maxO) selectOption(oi);
  } else if (['a','b','c','d','e'].includes(key)) {
    const oi = key.charCodeAt(0) - 97;
    if (oi < maxO) selectOption(oi);
  } else if (key === 'arrowright' || key === 'enter') {
    if (session.idx < session.items.length - 1) nextQuestion();
  } else if (key === 'arrowleft') {
    prevQuestion();
  } else if (key === 'f') {
    toggleFlagCurrent();
  }
});

// Aviso si se cierra la pestaña con un test a medias
window.addEventListener('beforeunload', e => {
  if (session && document.getElementById('view-quiz').classList.contains('active')) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// Init
renderHome();

// Banco activo en la cabecera
if (IS_CUSTOM_BANK) {
  document.getElementById('bankLabel').textContent = 'Banco importado · ' + SUBJECTS.length + (SUBJECTS.length === 1 ? ' asignatura' : ' asignaturas');
  document.getElementById('btnDemoBank').hidden = false;
}

