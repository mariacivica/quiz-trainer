// User progress stored in localStorage
// Progress state: { [qId]: { ok, err, last: 'ok'|'err', flagged, streak, ts, fts, reported } }
import { META_KEY, STORAGE_KEY } from './config.js';
import { applyAnswer, normalizeStat, toggleFlag } from './core/progress.js';
import { isDue } from './core/scheduler.js';
import { state } from './state.js';
import { readJSON, writeValue } from './storage.js';

const changeListeners = new Set();
let persist = true;

/** Without signing in, answers count only for the current visit: nothing is written to the browser. */
export function setPersistence(enabled) {
  persist = enabled;
}

/** Registers a callback for local changes to the data (used by the Drive sync). */
export function onLocalChange(fn) {
  changeListeners.add(fn);
  return () => changeListeners.delete(fn);
}

/** Tells the sync that local data changed (progress, question bank or a reset). */
export function notifyLocalChange() {
  changeListeners.forEach(fn => fn());
}

export function loadProgress() {
  const saved = readJSON(STORAGE_KEY, {});
  return saved && typeof saved === 'object' ? saved : {};
}

/**
 * Saves the progress. If it fails, storage.js notifies the user (see main.js).
 * `silent` is for data that comes from the sync itself, so it does not trigger another sync.
 */
export function saveProgress({ silent = false } = {}) {
  if (!persist) return true;
  const ok = writeValue(STORAGE_KEY, state.progress);
  if (!silent) notifyLocalChange();
  return ok;
}

/** Extra data needed to merge devices: when the progress was reset and when the bank changed. */
export function readMeta() {
  const meta = readJSON(META_KEY, {});
  return { resetAt: Number(meta?.resetAt) || 0, bankUpdatedAt: Number(meta?.bankUpdatedAt) || 0 };
}

export function writeMeta(changes) {
  return writeValue(META_KEY, { ...readMeta(), ...changes });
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
  const st = toggleFlag(state.progress[qid], Date.now());
  state.progress[qid] = st;
  saveProgress();
  return st.flagged;
}
