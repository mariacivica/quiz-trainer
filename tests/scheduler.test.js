import { describe, it, expect } from 'vitest';
import { isDue, reviewPriority, DAY_MS } from '../src/core/scheduler.js';
import { applyAnswer, normalizeStat } from '../src/core/progress.js';
const NOW = Date.UTC(2026, 11, 6, 10, 0, 0);
const daysAgo = d => NOW - d * DAY_MS;

describe('applyAnswer', () => {
  it('suma acierto, marca last=ok y sube la racha', () => {
    const st = applyAnswer(undefined, true, NOW);
    expect(st).toMatchObject({ ok: 1, err: 0, last: 'ok', streak: 1, ts: NOW });
  });

  it('un fallo reinicia la racha', () => {
    const st = applyAnswer({ ok: 3, err: 0, last: 'ok', streak: 3, ts: 1 }, false, NOW);
    expect(st).toMatchObject({ ok: 3, err: 1, last: 'err', streak: 0, ts: NOW });
  });

  it('no modifica el estado original', () => {
    const original = { ok: 1, err: 0, last: 'ok', streak: 1, ts: 1 };
    applyAnswer(original, true, NOW);
    expect(original).toEqual({ ok: 1, err: 0, last: 'ok', streak: 1, ts: 1 });
  });
});

describe('normalizeStat', () => {
  it('deduce la racha en progresos antiguos sin "streak"', () => {
    expect(normalizeStat({ ok: 2, err: 0, last: 'ok' }).streak).toBe(1);
    expect(normalizeStat({ ok: 0, err: 1, last: 'err' }).streak).toBe(0);
  });
});

describe('isDue', () => {
  it('una pregunta nueva no está pendiente de repaso', () => {
    expect(isDue(undefined, NOW)).toBe(false);
  });

  it('una pregunta fallada siempre toca repasarla', () => {
    expect(isDue({ last: 'err', streak: 0, ts: NOW }, NOW)).toBe(true);
  });

  it.each([
    [1, 0.5, false],
    [1, 1, true],
    [2, 2, false],
    [2, 3, true],
    [3, 6, false],
    [3, 7, true],
    [4, 13, false],
    [4, 14, true],
    [9, 14, true]
  ])('racha %i, respondida hace %f días -> %s', (streak, days, expected) => {
    expect(isDue({ last: 'ok', streak, ts: daysAgo(days) }, NOW)).toBe(expected);
  });
});

describe('reviewPriority', () => {
  const failed = { ok: 0, err: 2, last: 'err', streak: 0, ts: daysAgo(1) };
  const due = { ok: 1, err: 0, last: 'ok', streak: 1, ts: daysAgo(2) };
  const fresh = undefined;
  const mastered = { ok: 4, err: 0, last: 'ok', streak: 4, ts: daysAgo(1) };

  it('ordena: falladas > pendientes > nuevas > dominadas', () => {
    const p = st => reviewPriority(st, NOW);
    expect(p(failed)).toBeGreaterThan(p(due));
    expect(p(due)).toBeGreaterThan(p(fresh));
    expect(p(fresh)).toBeGreaterThan(p(mastered));
  });

  it('entre falladas, primero la que más se ha fallado', () => {
    const many = { ...failed, err: 5 };
    expect(reviewPriority(many, NOW)).toBeGreaterThan(reviewPriority(failed, NOW));
  });
});
