// Lógica pura de Repasa: sin DOM ni localStorage, para poder probarla de forma aislada.
// En el navegador se carga como script clásico (funciones globales); en Node se exporta para los tests.

const MAX_OPTIONS = 6;
// Intervalos de repaso (días) según aciertos seguidos: 0, 1, 3, 7, 14
const REVIEW_DAYS = [0, 1, 3, 7, 14];
const DAY_MS = 24 * 60 * 60 * 1000;
const SAFE_ID = /^[\w.-]+$/;

// ---------- Banco de preguntas ----------

/**
 * Valida y normaliza un banco importado. Lanza un Error con un mensaje para el usuario si no es válido.
 * Rellena los campos opcionales (ids, unit, category, explanation, reference).
 */
function validateBank(bank) {
  if (!Array.isArray(bank) || bank.length === 0) throw new Error('El archivo debe contener una lista de asignaturas.');
  const ids = new Set();
  bank.forEach((s, si) => {
    if (!s || typeof s.name !== 'string' || !Array.isArray(s.questions) || s.questions.length === 0)
      throw new Error(`Asignatura ${si + 1}: necesita "name" y una lista "questions" no vacía.`);
    s.id = SAFE_ID.test(String(s.id || '')) ? String(s.id) : 'subj_' + (si + 1);
    s.questions.forEach((q, qi) => {
      const where = `${s.name}, pregunta ${qi + 1}`;
      if (!q || typeof q.stem !== 'string' || !q.stem.trim()) throw new Error(`${where}: falta el enunciado ("stem").`);
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > MAX_OPTIONS)
        throw new Error(`${where}: "options" debe tener entre 2 y ${MAX_OPTIONS} opciones.`);
      if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length)
        throw new Error(`${where}: "correct" debe ser la posición (empezando en 0) de la opción correcta.`);
      q.id = q.id ? String(q.id) : `${s.id}_q${qi + 1}`;
      if (!SAFE_ID.test(q.id)) throw new Error(`${where}: el id solo puede tener letras, números, "_", "." o "-".`);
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

/** Unidades de una asignatura en orden natural ("Unidad 2" antes que "Unidad 10"). */
function unitsOf(subj) {
  return [...new Set(subj.questions.map(q => q.unit))]
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
}

function shortUnit(u) {
  return u.replace(/^Unidad\s*/i, 'U');
}

// ---------- Progreso ----------
// Estado de una pregunta: { ok, err, last: 'ok'|'err'|null, flagged, streak, ts, reported? }

function emptyStat() {
  return { ok: 0, err: 0, last: null, flagged: false, streak: 0, ts: 0 };
}

/** Completa estados antiguos que no tenían racha o fecha. No modifica el original. */
function normalizeStat(st) {
  const s = { ...emptyStat(), ...(st || {}) };
  if (st && st.streak === undefined) s.streak = s.last === 'ok' ? 1 : 0;
  return s;
}

/** Devuelve el nuevo estado tras responder una pregunta. */
function applyAnswer(st, isCorrect, now) {
  const s = normalizeStat(st);
  if (isCorrect) { s.ok++; s.last = 'ok'; s.streak++; }
  else { s.err++; s.last = 'err'; s.streak = 0; }
  s.ts = now;
  return s;
}

/**
 * Fusiona dos progresos sin perder información: máximos de aciertos y fallos,
 * y el último resultado y la racha del registro más reciente.
 */
function mergeProgress(current, incoming) {
  const result = { ...current };
  Object.keys(incoming || {}).forEach(qid => {
    const inc = incoming[qid];
    if (!inc || typeof inc !== 'object') return;
    const cur = current[qid] || { ok: 0, err: 0, last: null, flagged: false };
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
    result[qid] = merged;
  });
  return result;
}

// ---------- Repaso espaciado ----------

/** ¿Toca repasar esta pregunta? Las falladas siempre; las acertadas según su racha. */
function isDue(st, now) {
  const s = normalizeStat(st);
  if (s.last === null) return false;
  if (s.last === 'err') return true;
  const days = REVIEW_DAYS[Math.min(s.streak || 1, REVIEW_DAYS.length - 1)];
  return !s.ts || (now - s.ts) >= days * DAY_MS;
}

/** Prioridad de repaso (más alto = antes): falladas > pendientes de repaso > nuevas > dominadas. */
function reviewPriority(st, now) {
  const s = normalizeStat(st);
  if (s.last === 'err') return 3000 + s.err * 10 - s.ok;
  if (s.last === null) return 1000;
  if (isDue(s, now)) return 2000 + Math.min(999, (now - s.ts) / DAY_MS);
  return -s.streak;
}

// ---------- Corrección ----------

/** Nota sobre 10 con penalización por fallo (nunca negativa). Aprobado con 5. */
function computeScore({ ok, err, total, penalty = 0 }) {
  const raw = Math.max(0, ok - err * penalty);
  const grade10 = total ? (raw / total) * 10 : 0;
  return { grade10, pct: Math.round(grade10 * 10), passed: grade10 >= 5 };
}

// ---------- Utilidades ----------

/** Fisher-Yates. Acepta un generador aleatorio para poder probarlo de forma determinista. */
function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0');
}

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MAX_OPTIONS, REVIEW_DAYS, DAY_MS,
    validateBank, unitsOf, shortUnit,
    emptyStat, normalizeStat, applyAnswer, mergeProgress,
    isDue, reviewPriority, computeScore,
    shuffle, fmtTime, escapeHtml
  };
}
