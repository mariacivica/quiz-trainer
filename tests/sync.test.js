import { describe, it, expect } from 'vitest';
import { dropBeforeReset, mergeSnapshots } from '../src/core/sync.js';
import { mergeProgress, toggleFlag } from '../src/core/progress.js';

const bankA = [{ id: 's1', name: 'A', questions: [] }];
const bankB = [{ id: 's1', name: 'B', questions: [] }];

describe('mergeSnapshots', () => {
  it('keeps the local data when nothing is stored remotely yet', () => {
    const local = { resetAt: 0, progress: { q1: { ok: 1, err: 0, ts: 5 } }, bank: { updatedAt: 3, subjects: bankA } };
    const { snapshot, bankChanged } = mergeSnapshots(local, null);
    expect(snapshot.progress.q1).toMatchObject({ ok: 1 });
    expect(snapshot.bank.subjects).toBe(bankA);
    expect(bankChanged).toBe(false);
  });

  it('combines the answers given on both devices', () => {
    const { snapshot } = mergeSnapshots(
      { progress: { q1: { ok: 2, err: 0, last: 'ok', ts: 10 } } },
      { progress: { q2: { ok: 0, err: 1, last: 'err', ts: 20 } } }
    );
    expect(Object.keys(snapshot.progress).sort()).toEqual(['q1', 'q2']);
  });

  it('a reset on one device discards older answers from the other', () => {
    const { snapshot } = mergeSnapshots(
      { resetAt: 100, progress: { q3: { ok: 1, err: 0, ts: 150 } } },
      { resetAt: 0, progress: { q1: { ok: 9, err: 0, ts: 50 }, q2: { ok: 1, err: 0, ts: 120 } } }
    );
    expect(snapshot.resetAt).toBe(100);
    expect(Object.keys(snapshot.progress).sort()).toEqual(['q2', 'q3']);
  });

  it('takes the remote bank when it was changed more recently', () => {
    const { snapshot, bankChanged } = mergeSnapshots(
      { bank: { updatedAt: 10, subjects: bankA } },
      { bank: { updatedAt: 20, subjects: bankB } }
    );
    expect(snapshot.bank.subjects).toBe(bankB);
    expect(bankChanged).toBe(true);
  });

  it('keeps the local bank when it is newer, even if it is the sample bank (null)', () => {
    const { snapshot, bankChanged } = mergeSnapshots(
      { bank: { updatedAt: 30, subjects: null } },
      { bank: { updatedAt: 20, subjects: bankB } }
    );
    expect(snapshot.bank.subjects).toBeNull();
    expect(bankChanged).toBe(false);
  });

  it('a bank without timestamp still reaches a device that has no bank', () => {
    const { snapshot, bankChanged } = mergeSnapshots(
      { bank: { updatedAt: 0, subjects: null } },
      { bank: { updatedAt: 0, subjects: bankB } }
    );
    expect(snapshot.bank.subjects).toBe(bankB);
    expect(bankChanged).toBe(true);
  });

  it('ignores malformed remote data instead of failing', () => {
    const { snapshot } = mergeSnapshots({ progress: { q1: { ok: 1, ts: 1 } } }, { progress: 'oops', bank: 7 });
    expect(snapshot.progress.q1).toMatchObject({ ok: 1 });
    expect(snapshot.bank.subjects).toBeNull();
  });
});

describe('dropBeforeReset', () => {
  it('keeps everything when there was never a reset', () => {
    expect(dropBeforeReset({ q1: { ok: 1 } }, 0)).toEqual({ q1: { ok: 1 } });
  });

  it('counts a flag change as activity after the reset', () => {
    expect(dropBeforeReset({ q1: { ts: 1, fts: 200, flagged: true } }, 100)).toHaveProperty('q1');
  });
});

describe('flag sync', () => {
  it('removing a flag on one device wins over an older flag on the other', () => {
    const flagged = toggleFlag({ flagged: false }, 100);
    const unflagged = toggleFlag(flagged, 200);
    expect(mergeProgress({ q1: flagged }, { q1: unflagged }).q1.flagged).toBe(false);
    expect(mergeProgress({ q1: unflagged }, { q1: flagged }).q1.flagged).toBe(false);
  });

  it('records when the flag was toggled', () => {
    expect(toggleFlag({ flagged: false }, 42)).toMatchObject({ flagged: true, fts: 42 });
  });
});
