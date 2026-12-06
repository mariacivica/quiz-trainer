// Google sign-in with Google Identity Services (token model).
// The access token lives only in memory and lasts about an hour; nothing secret is stored.
// Requesting a token opens a Google popup, so it must be called from a click (browsers block other popups).

const GIS_SRC = 'https://accounts.google.com/gsi/client';
const EXPIRY_MARGIN_MS = 60 * 1000;

let gisPromise = null;
let token = null; // { value, expiresAt }

function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GIS_SRC;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gisPromise = null;
        reject(new Error('gis-load'));
      };
      document.head.append(script);
    });
  }
  return gisPromise;
}

/** Valid access token, or null if the user has to sign in (again). */
export function getToken() {
  return token && Date.now() < token.expiresAt - EXPIRY_MARGIN_MS ? token.value : null;
}

export function forgetToken() {
  token = null;
}

/**
 * Opens Google's popup and resolves with an access token.
 * Rejects with Error('popup-closed') if the user closes it, or Error('denied') if they refuse.
 */
export async function requestToken({ clientId, scope }) {
  await loadGis();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope,
      callback: response => {
        if (response.error || !response.access_token) {
          reject(new Error('denied'));
          return;
        }
        token = { value: response.access_token, expiresAt: Date.now() + Number(response.expires_in || 3600) * 1000 };
        resolve(token.value);
      },
      error_callback: error => reject(new Error(error?.type === 'popup_closed' ? 'popup-closed' : 'denied'))
    });
    client.requestAccessToken({ prompt: '' });
  });
}

/** E-mail address of the signed-in account (only to show who is signed in). */
export async function fetchEmail(accessToken) {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!response.ok) return '';
  const { email } = await response.json();
  return typeof email === 'string' ? email : '';
}

/** Revokes the current token at Google (best effort) and forgets it. */
export function revokeToken() {
  const value = token?.value;
  token = null;
  if (value && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(value, () => {});
}
