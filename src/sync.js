// Google Drive sync: keeps progress and the imported bank in step across the user's devices.
// Local-first: the app always works with localStorage; Drive is an optional copy that is merged in.
// Flow of a sync: read the file from Drive → merge with local data (core/sync.js) → save both sides.
import { BANK_KEY, DRIVE_FILE_NAME, DRIVE_SCOPE, GOOGLE_CLIENT_ID, SYNC_KEY } from './config.js';
import { validateBank } from './core/bank.js';
import { SNAPSHOT_VERSION, mergeSnapshots } from './core/sync.js';
import { $ } from './dom.js';
import { DriveError, createJsonFile, findFile, readJsonFile, updateJsonFile } from './drive.js';
import { toast } from './feedback.js';
import { forgetToken, getToken, requestToken, revokeToken } from './google-auth.js';
import { getLanguage, t } from './i18n/index.js';
import { loadDemoBank } from './io.js';
import { onLocalChange, readMeta, saveProgress, writeMeta } from './progress-store.js';
import { state } from './state.js';
import { readJSON, removeValue, writeValue } from './storage.js';

const PUSH_DELAY_MS = 3000;

// status: 'off' (not connected) | 'idle' (connected, needs a click to sign in) | 'syncing' | 'ok' | 'pending' | 'error'
let status = 'off';
let lastSyncAt = 0;
let pushTimer = null;
let running = null; // promise of the sync in progress
let rerun = false; // a change happened during a sync: sync again when it ends
let onDataChanged = () => {};

/** Sign-in only works on a real web address (http/https), never on a file opened with a double click. */
export function isSyncSupported() {
  return !!GOOGLE_CLIENT_ID && /^https?:$/.test(location.protocol);
}

function readSyncSettings() {
  const saved = readJSON(SYNC_KEY, {});
  return { connected: !!saved?.connected, lastSyncAt: Number(saved?.lastSyncAt) || 0 };
}

function saveSyncSettings(changes) {
  writeValue(SYNC_KEY, { ...readSyncSettings(), ...changes });
}

function setStatus(next) {
  status = next;
  renderSyncButton();
}

/** Updates every place that depends on the sync state: header button, data menu and getting started guide. */
export function renderSyncButton() {
  const supported = isSyncSupported();
  const connected = supported && status !== 'off';
  const show = (id, visible) => {
    const el = $(id);
    if (el) el.hidden = !visible;
  };
  show('menuSyncGroup', supported);
  show('menuSyncConnect', supported && !connected);
  show('menuSyncDisconnect', connected);
  show('startSyncText', supported);
  show('startBackupText', !supported);
  show('startSyncBtn', supported && !connected);
  const btn = $('btnSync');
  if (!btn) return;
  btn.hidden = !connected;
  if (!connected) return;
  const time = lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString(getLanguage(), { timeStyle: 'short' }) : '';
  const labels = {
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
      saveSyncSettings({ lastSyncAt });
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

/** Click on the sync button: signs in if needed (Google popup) and syncs. */
export async function connectOrSync() {
  if (!getToken()) {
    try {
      await requestToken({ clientId: GOOGLE_CLIENT_ID, scope: DRIVE_SCOPE });
    } catch (error) {
      const key = { 'popup-closed': 'sync.cancelled', 'gis-load': 'sync.gisFailed' }[error.message] || 'sync.denied';
      toast(t(key), { type: key === 'sync.cancelled' ? 'info' : 'error' });
      return;
    }
    if (status === 'off') {
      saveSyncSettings({ connected: true });
      toast(t('sync.connected'), { type: 'success' });
    }
  }
  await syncNow();
}

export function disconnectSync() {
  clearTimeout(pushTimer);
  revokeToken();
  saveSyncSettings({ connected: false });
  setStatus('off');
  toast(t('sync.disconnected'));
}

/** Sets up the button and the automatic sync. `dataChanged` re-renders the app after receiving data. */
export function initSync({ dataChanged } = {}) {
  if (dataChanged) onDataChanged = dataChanged;
  const settings = readSyncSettings();
  lastSyncAt = settings.lastSyncAt;
  status = isSyncSupported() && settings.connected ? 'idle' : 'off';
  renderSyncButton();
  onLocalChange(schedulePush);
  // Coming back to the tab: fetch what other devices may have saved meanwhile
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && status !== 'off' && getToken()) syncNow();
  });
}
