// Who is using the app, without importing the sync machinery (avoids import cycles).
//   'out'   → Google sign-in is available but the user has not signed in: only the sample questions,
//             and nothing is saved.
//   'in'    → signed in with Google: own questions and progress, saved here and in their Drive.
//   'local' → sign-in is not available (no Client ID, e.g. a fork, or a file opened with a double click):
//             the app works as before, saving only in this browser.
import { GOOGLE_CLIENT_ID, SYNC_KEY } from './config.js';
import { readJSON, writeValue } from './storage.js';

/** Sign-in only works on a real web address (http/https), never on a file opened with a double click. */
export function isSignInAvailable() {
  return !!GOOGLE_CLIENT_ID && /^https?:$/.test(location.protocol);
}

export function readSession() {
  const saved = readJSON(SYNC_KEY, {});
  return {
    connected: !!saved?.connected,
    email: typeof saved?.email === 'string' ? saved.email : '',
    lastSyncAt: Number(saved?.lastSyncAt) || 0
  };
}

export function saveSession(changes) {
  writeValue(SYNC_KEY, { ...readSession(), ...changes });
}

export function getAuthMode() {
  if (!isSignInAvailable()) return 'local';
  return readSession().connected ? 'in' : 'out';
}

/** Can this device keep progress and an own question bank? */
export const canSave = () => getAuthMode() !== 'out';

/**
 * Shows the elements meant for the current mode. Markup declares them with data-show="in out local"
 * (any combination); elements without data-show are always visible.
 */
export function applyAuthVisibility(root = document) {
  const mode = getAuthMode();
  root.querySelectorAll('[data-show]').forEach(el => {
    el.hidden = !el.dataset.show.split(' ').includes(mode);
  });
}
