// Stat of a question: { ok, err, last: 'ok'|'err'|null, flagged, streak, ts, fts?, reported? }
// ts: time of the last answer; fts: time the flag was last toggled (used when syncing devices).

export function emptyStat() {
  return { ok: 0, err: 0, last: null, flagged: false, streak: 0, ts: 0 };
}

/** Fills in older stats that had no streak or timestamp. Does not modify the original. */
export function normalizeStat(st) {
  const s = { ...emptyStat(), ...(st || {}) };
  if (st && st.streak === undefined) s.streak = s.last === 'ok' ? 1 : 0;
  return s;
}

/** Returns the new stat after answering a question. */
export function applyAnswer(st, isCorrect, now) {
  const s = normalizeStat(st);
  if (isCorrect) {
    s.ok++;
    s.last = 'ok';
    s.streak++;
  } else {
    s.err++;
    s.last = 'err';
    s.streak = 0;
  }
  s.ts = now;
  return s;
}

/**
 * Flag of a merged stat. If either side records when the flag was last toggled (fts),
 * the most recent toggle wins, so removing a flag on one device also removes it on the others.
 * Older stats without fts keep the flag if either side has it.
 */
function mergeFlag(cur, inc) {
  if (cur.fts || inc.fts) return !!((inc.fts || 0) >= (cur.fts || 0) ? inc.flagged : cur.flagged);
  return !!(inc.flagged || cur.flagged);
}

/** Toggles the flag of a stat and records when it happened. Does not modify the original. */
export function toggleFlag(st, now) {
  const s = normalizeStat(st);
  s.flagged = !s.flagged;
  s.fts = now;
  return s;
}

/**
 * Merges two progress objects without losing information: the maximum correct and wrong counts,
 * and the last result and streak from the most recent record.
 */
export function mergeProgress(current, incoming) {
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
      flagged: mergeFlag(cur, inc)
    };
    if (newer.streak !== undefined) merged.streak = newer.streak;
    if (inc.ts || cur.ts) merged.ts = Math.max(inc.ts || 0, cur.ts || 0);
    if (inc.fts || cur.fts) merged.fts = Math.max(inc.fts || 0, cur.fts || 0);
    if (inc.reported || cur.reported) merged.reported = inc.reported || cur.reported;
    result[qid] = merged;
  });
  return result;
}
