// Minimal Google Drive client for the app's hidden folder (appDataFolder).
// Only this app can see that folder; it does not appear in the user's Drive file list.
// Uses fetch with an OAuth access token; no Google SDK needed.

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

export class DriveError extends Error {
  constructor(status, message) {
    super(message || `Google Drive responded ${status}`);
    this.name = 'DriveError';
    this.status = status;
  }

  /** The token expired or was revoked: the user has to sign in again. */
  get isAuthError() {
    return this.status === 401 || this.status === 403;
  }
}

async function request(token, url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) }
  });
  if (!response.ok) throw new DriveError(response.status);
  return response;
}

/** Id of the file with that name in the app folder, or null if it does not exist yet. */
export async function findFile(token, name) {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${name.replace(/'/g, "\\'")}' and trashed = false`,
    fields: 'files(id)',
    pageSize: '1'
  });
  const response = await request(token, `${API}?${params}`);
  const { files } = await response.json();
  return files && files.length ? files[0].id : null;
}

export async function readJsonFile(token, id) {
  const response = await request(token, `${API}/${encodeURIComponent(id)}?alt=media`);
  return response.json();
}

/** Creates the file in the app folder and returns its id. */
export async function createJsonFile(token, name, data) {
  const boundary = `quiz-trainer-${Math.random().toString(36).slice(2)}`;
  const metadata = { name, parents: ['appDataFolder'], mimeType: 'application/json' };
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(data)}\r\n` +
    `--${boundary}--`;
  const response = await request(token, `${UPLOAD}?uploadType=multipart&fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body
  });
  const { id } = await response.json();
  return id;
}

export async function updateJsonFile(token, id, data) {
  await request(token, `${UPLOAD}/${encodeURIComponent(id)}?uploadType=media`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
