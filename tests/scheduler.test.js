import { describe, it, expect } from 'vitest';
import { isDue, reviewPriority, DAY_MS } from '../src/core/scheduler.js';
import { applyAnswer, normalizeStat } from '../src/core/progress.js';
const NOW = Date.UTC(2026, 11, 6, 10, 0, 0);
const daysAgo = d => NOW - d * DAY_MS;

describe('applyAnswer', () => {
  it('counts a correct answer, sets last=ok and increases the streak', () => {
    const st = applyAnswer(undefined, true, NOW);
    expect(st).toMatchObject({ ok: 1, err: 0, last: 'ok', streak: 1, ts: NOW });
  });

  it('a wrong answer resets the streak', () => {
    const st = applyAnswer({ ok: 3, err: 0, last: 'ok', streak: 3, ts: 1 }, false, NOW);
    expect(st).toMatchObject({ ok: 3, err: 1, last: 'err', streak: 0, ts: NOW });
  });

  it('does not modify the original stat', () => {
    const original = { ok: 1, err: 0, last: 'ok', streak: 1, ts: 1 };
    applyAnswer(original, true, NOW);
    expect(original).toEqual({ ok: 1, err: 0, last: 'ok', streak: 1, ts: 1 });
  });
});

describe('normalizeStat', () => {
  it('infers the streak for older progress without "streak"', () => {
    expect(normalizeStat({ ok: 2, err: 0, last: 'ok' }).streak).toBe(1);
    expect(normalizeStat({ ok: 0, err: 1, last: 'err' }).streak).toBe(0);
  });
});

describe('isDue', () => {
  it('a new question is not due for review', () => {
    expect(isDue(undefined, NOW)).toBe(false);
  });

  it('a failed question is always due', () => {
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
  ])('streak %i, answered %f days ago -> %s', (streak, days, expected) => {
    expect(isDue({ last: 'ok', streak, ts: daysAgo(days) }, NOW)).toBe(expected);
  });
});

describe('reviewPriority', () => {
  const failed = { ok: 0, err: 2, last: 'err', streak: 0, ts: daysAgo(1) };
  const due = { ok: 1, err: 0, last: 'ok', streak: 1, ts: daysAgo(2) };
  const fresh = undefined;
  const mastered = { ok: 4, err: 0, last: 'ok', streak: 4, ts: daysAgo(1) };

  it('orders failed > due > new > mastered', () => {
    const p = st => reviewPriority(st, NOW);
    expect(p(failed)).toBeGreaterThan(p(due));
    expect(p(due)).toBeGreaterThan(p(fresh));
    expect(p(fresh)).toBeGreaterThan(p(mastered));
  });

  it('among failed questions, the most missed comes first', () => {
    const many = { ...failed, err: 5 };
    expect(reviewPriority(many, NOW)).toBeGreaterThan(reviewPriority(failed, NOW));
  });
});
