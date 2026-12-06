// Spaced repetition: when each question comes back and in which order they are prioritised.
import { normalizeStat } from './progress.js';

// Review intervals (days) by correct-answer streak: 0, 1, 3, 7, 14
export const REVIEW_DAYS = [0, 1, 3, 7, 14];
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Is this question due for review? Failed ones always are; correct ones depending on their streak. */
export function isDue(st, now) {
  const s = normalizeStat(st);
  if (s.last === null) return false;
  if (s.last === 'err') return true;
  const days = REVIEW_DAYS[Math.min(s.streak || 1, REVIEW_DAYS.length - 1)];
  return !s.ts || now - s.ts >= days * DAY_MS;
}

/** Review priority (higher = sooner): failed > due for review > new > mastered. */
export function reviewPriority(st, now) {
  const s = normalizeStat(st);
  if (s.last === 'err') return 3000 + s.err * 10 - s.ok;
  if (s.last === null) return 1000;
  if (isDue(s, now)) return 2000 + Math.min(999, (now - s.ts) / DAY_MS);
  return -s.streak;
}
