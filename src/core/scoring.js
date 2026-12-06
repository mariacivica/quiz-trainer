/** Mark out of 10 with a penalty per wrong answer (never negative). Pass mark: 5. */
export function computeScore({ ok, err, total, penalty = 0 }) {
  const raw = Math.max(0, ok - err * penalty);
  const grade10 = total ? (raw / total) * 10 : 0;
  return { grade10, pct: Math.round(grade10 * 10), passed: grade10 >= 5 };
}
