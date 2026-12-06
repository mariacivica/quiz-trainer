// Google account and Drive sync: signing in keeps progress and the imported bank in step across devices.
// Without signing in, only the sample questions can be tried and nothing is saved (see auth-state.js).
// Flow of a sync: read the file from Drive → merge with local data (core/sync.js) → save both sides.
import { BANK_KEY, DRIVE_FILE_NAME, GOOGLE_CLIENT_ID, GOOGLE_SCOPES, META_KEY, STORAGE_KEY } from './config.js';
import { applyAuthVisibility, getAuthMode, isSignInAvailable, readSession, saveSession } from './auth-state.js';
import { validateBank } from './core/bank.js';
import { mergeProgress } from './core/progress.js';
import { SNAPSHOT_VERSION, mergeSnapshots } from './core/sync.js';
import { $ } from './dom.js';
import { DriveError, createJsonFile, findFile, readJsonFile, updateJsonFile } from './drive.js';
import { confirmDialog, toast } from './feedback.js';
import { fetchEmail, forgetToken, getToken, requestToken, revokeToken } from './google-auth.js';
import { getLanguage, t } from './i18n/index.js';
import { loadDemoBank } from './io.js';
import { loadProgress, onLocalChange, readMeta, saveProgress, setPersistence, writeMeta } from './progress-store.js';
import { state } from './state.js';
import { readJSON, removeValue, writeValue } from './storage.js';

const PUSH_DELAY_MS = 3000;

// status: 'off' (signed out) | 'idle' (signed in, needs a click to refresh the Google session)
//         | 'syncing' | 'ok' | 'pending' | 'error'
let status = 'off';
let lastSyncAt = 0;
let pushTimer = null;
let running = null; // promise of the sync in progress
let rerun = false; // a change happened during a sync: sync again when it ends
let onDataChanged = () => {};

/** Kept for the tests and callers that only need to know if Google sign-in can be used here. */
export const isSyncSupported = isSignInAvailable;

function setStatus(next) {
  status = next;
  renderSyncButton();
}

/** Updates everything that depends on the session: header buttons, account e-mail, menu and guide. */
export function renderSyncButton() {
  applyAuthVisibility();
  document.querySelectorAll('[data-account-email]').forEach(el => {
    el.textContent = readSession().email || t('account.google');
  });
  const btn = $('btnSync');
  if (!btn) return;
  btn.hidden = getAuthMode() !== 'in';
  if (btn.hidden) return;
  const time = lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString(getLanguage(), { timeStyle: 'short' }) : '';
  const labels = {
    off: t('sync.resume'),
    idle: t('sync.resume'),
    syncing: t('sync.syncing'),
    ok: t('sync.done', { time }),
    pending: t('sync.pending'),
    error: t('sync.retry')
  };
  btn.textContent = labels[status];
  btn.title = t('sync.syncHint');
  btn.setAttribute('aria-busy', String(status === 'syncing'));
  btn.classList.toggle('is-pending', status === 'pending' || status === 'error');
}

function localSnapshot() {
  const meta = readMeta();
  const subjects = readJSON(BANK_KEY, null);
  // A bank imported before sync existed has no timestamp: count it as 1 ms, so it still beats
  // "no bank" on another device but loses to any bank imported later
  const updatedAt = meta.bankUpdatedAt || (subjects ? 1 : 0);
  return { resetAt: meta.resetAt, progress: state.progress, bank: { updatedAt, subjects } };
}

/** Applies the merged data to this device. Returns true if the question bank changed. */
function applyLocally(snapshot, bankChanged) {
  state.progress = snapshot.progress;
  saveProgress({ silent: true });
  writeMeta({ resetAt: snapshot.resetAt });
  if (!bankChanged) return false;
  let subjects = null;
  if (snapshot.bank.subjects) {
    try {
      subjects = validateBank(structuredClone(snapshot.bank.subjects));
    } catch (error) {
      console.warn('The bank stored in Drive is not valid; keeping the local one:', error);
      return false;
    }
  }
  if (subjects) writeValue(BANK_KEY, snapshot.bank.subjects);
  else removeValue(BANK_KEY);
  writeMeta({ bankUpdatedAt: snapshot.bank.updatedAt });
  state.subjects = subjects || loadDemoBank(getLanguage());
  state.isCustomBank = !!subjects;
  return true;
}

/** JSON with sorted keys, so two equal objects compare equal whatever order their keys were written in. */
function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.keys(value)
      .filter(key => value[key] !== undefined)
      .sort()
      .map(key => `${JSON.stringify(key)}:${stableJson(value[key])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/** Does Drive already hold exactly this data? Then there is nothing to upload. */
const sameData = (a, b) =>
  !!b &&
  a.resetAt === (Number(b.resetAt) || 0) &&
  stableJson(a.progress) === stableJson(b.progress) &&
  stableJson(a.bank) === stableJson(b.bank);

async function syncWithDrive(token) {
  const fileId = await findFile(token, DRIVE_FILE_NAME);
  const remote = fileId ? await readJsonFile(token, fileId) : null;
  const { snapshot, bankChanged } = mergeSnapshots(localSnapshot(), remote);
  const payload = { app: 'quiz-trainer', ...snapshot, version: SNAPSHOT_VERSION, savedAt: new Date().toISOString() };
  if (!fileId) await createJsonFile(token, DRIVE_FILE_NAME, payload);
  else if (!sameData(snapshot, remote)) await updateJsonFile(token, fileId, payload);
  return applyLocally(snapshot, bankChanged);
}

function describeError(error) {
  if (error instanceof DriveError) return error.isAuthError ? t('sync.expired') : t('sync.serverError');
  if (error instanceof TypeError) return t('sync.offline'); // fetch fails with TypeError without a connection
  return t('sync.failed');
}

/** Syncs now if there is a valid token; otherwise leaves the changes pending until the next click. */
export function syncNow() {
  if (running) {
    rerun = true;
    return running;
  }
  const token = getToken();
  if (!token) {
    if (status !== 'off') setStatus(status === 'idle' ? 'idle' : 'pending');
    return Promise.resolve();
  }
  clearTimeout(pushTimer);
  setStatus('syncing');
  running = syncWithDrive(token)
    .then(bankChanged => {
      lastSyncAt = Date.now();
      saveSession({ lastSyncAt });
      setStatus('ok');
      onDataChanged({ bankChanged });
      if (bankChanged) toast(t('sync.bankUpdated'), { type: 'success' });
    })
    .catch(error => {
      if (error instanceof DriveError && error.isAuthError) {
        forgetToken();
        setStatus('pending');
      } else setStatus('error');
      toast(describeError(error), { type: 'error' });
    })
    .finally(() => {
      running = null;
      if (rerun) {
        rerun = false;
        syncNow();
      }
    });
  return running;
}

function schedulePush() {
  if (status === 'off') return;
  if (!getToken()) {
    setStatus('pending');
    return;
  }
  clearTimeout(pushTimer);
  pushTimer = setTimeout(syncNow, PUSH_DELAY_MS);
}

/** First sign-in on this device: keeps what was stored here and what was answered while trying the samples. */
function startSession(email) {
  saveSession({ connected: true, email });
  setPersistence(true);
  state.progress = mergeProgress(loadProgress(), state.progress);
  saveProgress({ silent: true });
  const stored = readJSON(BANK_KEY, null);
  if (stored) {
    try {
      state.subjects = validateBank(structuredClone(stored));
      state.isCustomBank = true;
    } catch (error) {
      console.warn('Saved bank is not valid, keeping the sample bank:', error);
    }
  }
}

/** Click on "Sign in with Google" or on the sync button: opens Google's popup if needed and syncs. */
export async function connectOrSync() {
  if (!getToken()) {
    let token;
    try {
      token = await requestToken({ clientId: GOOGLE_CLIENT_ID, scope: GOOGLE_SCOPES });
    } catch (error) {
      const key = { 'popup-closed': 'sync.cancelled', 'gis-load': 'sync.gisFailed' }[error.message] || 'sync.denied';
      toast(t(key), { type: key === 'sync.cancelled' ? 'info' : 'error' });
      return;
    }
    const email = await fetchEmail(token).catch(() => '');
    if (status === 'off') {
      startSession(email);
      status = 'idle';
      toast(t('sync.connected'), { type: 'success' });
    } else if (email) saveSession({ email });
  }
  await syncNow();
}

/**
 * Signs out: the data stays in the user's Drive, but is removed from this device,
 * so nobody else using this browser can see it.
 */
export async function disconnectSync() {
  const ok = await confirmDialog({
    title: t('signOut.title'),
    message: t('signOut.message'),
    okText: t('signOut.ok')
  });
  if (!ok) return;
  clearTimeout(pushTimer);
  revokeToken();
  [BANK_KEY, STORAGE_KEY, META_KEY].forEach(removeValue);
  saveSession({ connected: false, email: '', lastSyncAt: 0 });
  location.reload();
}

/** Sets up the session state and the automatic sync. `dataChanged` re-renders the app after receiving data. */
export function initSync({ dataChanged } = {}) {
  if (dataChanged) onDataChanged = dataChanged;
  const session = readSession();
  lastSyncAt = session.lastSyncAt;
  const mode = getAuthMode();
  status = mode === 'in' ? 'idle' : 'off';
  setPersistence(mode !== 'out');
  renderSyncButton();
  onLocalChange(schedulePush);
  // Coming back to the tab: fetch what other devices may have saved meanwhile
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && status !== 'off' && getToken()) syncNow();
  });
}
