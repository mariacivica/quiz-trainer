import { describe, it, expect } from 'vitest';
import { computeScore } from '../src/core/scoring.js';
import { shuffle, fmtTime, escapeHtml } from '../src/core/utils.js';

describe('computeScore', () => {
  it('without penalty: 7 out of 10 is a 7 and passes', () => {
    expect(computeScore({ ok: 7, err: 3, total: 10 })).toEqual({ grade10: 7, pct: 70, passed: true });
  });

  it('applies the penalty per wrong answer', () => {
    expect(computeScore({ ok: 6, err: 4, total: 10, penalty: 0.25 }).grade10).toBe(5);
  });

  it('the mark is never negative', () => {
    expect(computeScore({ ok: 1, err: 9, total: 10, penalty: 1 }).grade10).toBe(0);
  });

  it('an empty test does not divide by zero', () => {
    expect(computeScore({ ok: 0, err: 0, total: 0 })).toEqual({ grade10: 0, pct: 0, passed: false });
  });
});

describe('shuffle', () => {
  it('keeps the same items and does not modify the original array', () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(input);
    expect(out).not.toBe(input);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it('is deterministic with a fixed generator', () => {
    const rng = () => 0;
    expect(shuffle([1, 2, 3, 4], rng)).toEqual([2, 3, 4, 1]);
  });
});

describe('fmtTime', () => {
  it.each([
    [0, '00:00'],
    [65, '01:05'],
    [5400, '1:30:00'],
    [-5, '00:00']
  ])('%i s -> %s', (sec, txt) => {
    expect(fmtTime(sec)).toBe(txt);
  });
});

describe('escapeHtml', () => {
  it('neutralises HTML to prevent XSS', () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    expect(escapeHtml("O'Brien & co")).toBe('O&#39;Brien &amp; co');
  });
});
