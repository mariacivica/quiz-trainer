// Pure logic to merge the data of two devices (no network, no DOM).
//
// A snapshot is what one device knows:
//   { resetAt, progress, bank: { updatedAt, subjects } }
// - resetAt: when the progress was last reset. Answers older than that are discarded on both sides,
//   so a reset on one device is not undone by the data of another.
// - bank.subjects: the imported question bank, or null for the sample bank.
//   The most recently changed bank wins (importing a bank or going back to the sample counts as a change).
import { mergeProgress } from './progress.js';

export const SNAPSHOT_VERSION = 1;

/** Last moment a stat was touched: an answer (ts) or a flag change (fts). */
const touchedAt = st => Math.max(st?.ts || 0, st?.fts || 0);

/** Drops the stats that were last touched before the reset. */
export function dropBeforeReset(progress, resetAt) {
  if (!resetAt) return { ...progress };
  const kept = {};
  Object.entries(progress || {}).forEach(([qid, st]) => {
    if (touchedAt(st) > resetAt) kept[qid] = st;
  });
  return kept;
}

function normalizeSnapshot(snap) {
  return {
    resetAt: Number(snap?.resetAt) || 0,
    progress: snap?.progress && typeof snap.progress === 'object' ? snap.progress : {},
    bank: {
      updatedAt: Number(snap?.bank?.updatedAt) || 0,
      subjects: Array.isArray(snap?.bank?.subjects) ? snap.bank.subjects : null
    }
  };
}

/**
 * Merges the local snapshot with the one stored remotely (which may be null on the first sync).
 * @returns {{ snapshot: object, bankChanged: boolean }} bankChanged is true when the local bank must be replaced
 */
export function mergeSnapshots(local, remote) {
  const loc = normalizeSnapshot(local);
  const rem = normalizeSnapshot(remote);
  const resetAt = Math.max(loc.resetAt, rem.resetAt);
  const progress = mergeProgress(dropBeforeReset(loc.progress, resetAt), dropBeforeReset(rem.progress, resetAt));
  // Same timestamp but only the remote side has a bank (e.g. both without timestamp): a bank beats no bank
  const remoteBankIsNewer =
    rem.bank.updatedAt > loc.bank.updatedAt ||
    (rem.bank.updatedAt === loc.bank.updatedAt && !loc.bank.subjects && !!rem.bank.subjects);
  return {
    snapshot: { version: SNAPSHOT_VERSION, resetAt, progress, bank: remoteBankIsNewer ? rem.bank : loc.bank },
    bankChanged: remoteBankIsNewer
  };
}
