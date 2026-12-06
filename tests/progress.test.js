import { describe, it, expect } from 'vitest';
import { mergeProgress } from '../src/core/progress.js';

describe('mergeProgress', () => {
  it('adds questions that only exist in the imported progress', () => {
    const merged = mergeProgress({}, { q1: { ok: 1, err: 0, last: 'ok', ts: 10 } });
    expect(merged.q1).toMatchObject({ ok: 1, last: 'ok' });
  });

  it('keeps the highest correct and wrong counts from both sides', () => {
    const merged = mergeProgress(
      { q1: { ok: 5, err: 1, last: 'ok', ts: 100 } },
      { q1: { ok: 2, err: 3, last: 'err', ts: 50 } }
    );
    expect(merged.q1).toMatchObject({ ok: 5, err: 3 });
  });

  it('takes the last result and streak from the most recent record', () => {
    const merged = mergeProgress(
      { q1: { ok: 1, err: 0, last: 'ok', streak: 1, ts: 100 } },
      { q1: { ok: 1, err: 1, last: 'err', streak: 0, ts: 200 } }
    );
    expect(merged.q1).toMatchObject({ last: 'err', streak: 0, ts: 200 });
  });

  it('keeps flags and reports even if only one side has them', () => {
    const merged = mergeProgress(
      { q1: { ok: 0, err: 0, last: null, flagged: true, ts: 1 } },
      { q1: { ok: 0, err: 0, last: null, flagged: false, reported: 'Errata', ts: 2 } }
    );
    expect(merged.q1).toMatchObject({ flagged: true, reported: 'Errata' });
  });

  it('ignores invalid entries and does not modify the current progress', () => {
    const current = { q1: { ok: 1, err: 0, last: 'ok', ts: 1 } };
    const merged = mergeProgress(current, { q2: null, q3: 'texto' });
    expect(Object.keys(merged)).toEqual(['q1']);
    expect(merged).not.toBe(current);
  });
});
