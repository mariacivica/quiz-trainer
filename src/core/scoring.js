/** Nota sobre 10 con penalización por fallo (nunca negativa). Aprobado con 5. */
export function computeScore({ ok, err, total, penalty = 0 }) {
  const raw = Math.max(0, ok - err * penalty);
  const grade10 = total ? (raw / total) * 10 : 0;
  return { grade10, pct: Math.round(grade10 * 10), passed: grade10 >= 5 };
}
