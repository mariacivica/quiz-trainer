// Progreso del usuario guardado en localStorage
// Progress state: { [qId]: { ok, err, last: 'ok'|'err', flagged, streak, ts, reported } }
import { STORAGE_KEY } from './config.js';
import { applyAnswer, normalizeStat } from './core/progress.js';
import { isDue } from './core/scheduler.js';
import { state } from './state.js';
import { readJSON, writeValue } from './storage.js';

export function loadProgress() {
  const saved = readJSON(STORAGE_KEY, {});
  return saved && typeof saved === 'object' ? saved : {};
}

/** Guarda el progreso. Si falla, storage.js avisa al usuario (ver main.js). */
export function saveProgress() {
  return writeValue(STORAGE_KEY, state.progress);
}

export function getQStat(qid) {
  return normalizeStat(state.progress[qid]);
}

export function recordAnswer(qid, isCorrect) {
  state.progress[qid] = applyAnswer(state.progress[qid], isCorrect, Date.now());
  saveProgress();
}

export function countDue(qs) {
  const now = Date.now();
  return qs.filter(q => isDue(getQStat(q.id), now)).length;
}

export function toggleFlagById(qid) {
  const st = getQStat(qid);
  st.flagged = !st.flagged;
  state.progress[qid] = st;
  saveProgress();
  return st.flagged;
}
