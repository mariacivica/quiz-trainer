// Estado de una pregunta: { ok, err, last: 'ok'|'err'|null, flagged, streak, ts, reported? }

export function emptyStat() {
  return { ok: 0, err: 0, last: null, flagged: false, streak: 0, ts: 0 };
}

/** Completa estados antiguos que no tenían racha o fecha. No modifica el original. */
export function normalizeStat(st) {
  const s = { ...emptyStat(), ...(st || {}) };
  if (st && st.streak === undefined) s.streak = s.last === 'ok' ? 1 : 0;
  return s;
}

/** Devuelve el nuevo estado tras responder una pregunta. */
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
 * Fusiona dos progresos sin perder información: máximos de aciertos y fallos,
 * y el último resultado y la racha del registro más reciente.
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
      flagged: !!(inc.flagged || cur.flagged)
    };
    if (newer.streak !== undefined) merged.streak = newer.streak;
    if (inc.ts || cur.ts) merged.ts = Math.max(inc.ts || 0, cur.ts || 0);
    if (inc.reported || cur.reported) merged.reported = inc.reported || cur.reported;
    result[qid] = merged;
  });
  return result;
}
