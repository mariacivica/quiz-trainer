// Repaso espaciado: cuándo vuelve cada pregunta y en qué orden se priorizan.
import { normalizeStat } from './progress.js';

// Intervalos de repaso (días) según aciertos seguidos: 0, 1, 3, 7, 14
export const REVIEW_DAYS = [0, 1, 3, 7, 14];
export const DAY_MS = 24 * 60 * 60 * 1000;

/** ¿Toca repasar esta pregunta? Las falladas siempre; las acertadas según su racha. */
export function isDue(st, now) {
  const s = normalizeStat(st);
  if (s.last === null) return false;
  if (s.last === 'err') return true;
  const days = REVIEW_DAYS[Math.min(s.streak || 1, REVIEW_DAYS.length - 1)];
  return !s.ts || (now - s.ts) >= days * DAY_MS;
}

/** Prioridad de repaso (más alto = antes): falladas > pendientes de repaso > nuevas > dominadas. */
export function reviewPriority(st, now) {
  const s = normalizeStat(st);
  if (s.last === 'err') return 3000 + s.err * 10 - s.ok;
  if (s.last === null) return 1000;
  if (isDue(s, now)) return 2000 + Math.min(999, (now - s.ts) / DAY_MS);
  return -s.streak;
}
