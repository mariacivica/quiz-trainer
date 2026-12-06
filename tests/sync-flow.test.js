// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';

let token = null;
vi.mock('../src/config.js', async importOriginal => ({ ...(await importOriginal()), GOOGLE_CLIENT_ID: 'test-client' }));
vi.mock('../src/google-auth.js', () => ({
  getToken: () => token,
  forgetToken: () => {
    token = null;
  },
  requestToken: vi.fn(async () => {
    token = 'tok';
    return token;
  }),
  fetchEmail: vi.fn(async () => 'ana@example.com'),
  revokeToken: vi.fn(() => {
    token = null;
  })
}));
vi.mock('../src/feedback.js', async importOriginal => ({
  ...(await importOriginal()),
  confirmDialog: vi.fn(async () => true)
}));
vi.mock('../src/drive.js', async importOriginal => {
  const real = await importOriginal();
  return {
    DriveError: real.DriveError,
    findFile: vi.fn(),
    readJsonFile: vi.fn(),
    createJsonFile: vi.fn(),
    updateJsonFile: vi.fn()
  };
});

const drive = await import('../src/drive.js');
const { BANK_KEY, STORAGE_KEY, SYNC_KEY } = await import('../src/config.js');
const { state } = await import('../src/state.js');
const { recordAnswer } = await import('../src/progress-store.js');
const { connectOrSync, disconnectSync, initSync, syncNow } = await import('../src/sync.js');

const remoteBank = [
  {
    id: 'm1',
    name: 'Remote subject',
    questions: [{ id: 'm1_q1', unit: 'U1', category: 'Theory', stem: 'Q?', options: ['a', 'b'], correct: 0 }]
  }
];

const dataChanged = vi.fn();

const DOM = `
  <button id="btnSignIn" data-show="out"></button>
  <button id="btnSync"></button>
  <span data-account-email></span>
  <button id="menuSignOut" data-show="in"></button>
  <button id="menuUseMine" data-show="in local"></button>
  <div id="toasts"></div>`;

/** Simulates a device where the user signed in earlier (session saved, Google token still valid). */
function signedIn() {
  localStorage.setItem(SYNC_KEY, JSON.stringify({ connected: true, email: 'ana@example.com' }));
  token = 'tok';
  initSync({ dataChanged });
}

beforeEach(() => {
  token = null;
  localStorage.clear();
  vi.clearAllMocks();
  document.body.innerHTML = DOM;
  state.progress = {};
  state.isCustomBank = false;
  initSync({ dataChanged });
});

describe('Drive sync flow', () => {
  it('signing in keeps the answers given while trying the samples and uploads them', async () => {
    state.progress = { q1: { ok: 1, err: 0, last: 'ok', ts: 10 } };
    drive.findFile.mockResolvedValue(null);
    await connectOrSync();
    expect(drive.createJsonFile).toHaveBeenCalledTimes(1);
    const payload = drive.createJsonFile.mock.calls[0][2];
    expect(payload.progress.q1).toMatchObject({ ok: 1 });
    expect(document.getElementById('btnSync').textContent).toContain('✓');
    expect(document.getElementById('btnSync').hidden).toBe(false);
    expect(document.getElementById('btnSignIn').hidden).toBe(true);
    expect(document.getElementById('menuSignOut').hidden).toBe(false);
    expect(document.querySelector('[data-account-email]').textContent).toBe('ana@example.com');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).q1).toMatchObject({ ok: 1 });
  });

  it('downloads a newer bank and the other device answers', async () => {
    signedIn();
    drive.findFile.mockResolvedValue('f1');
    drive.readJsonFile.mockResolvedValue({
      resetAt: 0,
      progress: { m1_q1: { ts: 50, streak: 0, flagged: false, last: 'err', err: 1, ok: 0 } },
      bank: { updatedAt: 99, subjects: remoteBank }
    });
    await syncNow();
    expect(state.isCustomBank).toBe(true);
    expect(state.subjects[0].name).toBe('Remote subject');
    expect(JSON.parse(localStorage.getItem(BANK_KEY))[0].id).toBe('m1');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).m1_q1).toMatchObject({ err: 1 });
    expect(dataChanged).toHaveBeenCalledWith({ bankChanged: true });
    expect(drive.updateJsonFile).not.toHaveBeenCalled(); // same data in another key order: nothing to upload
  });

  it('uploads a bank imported before sync existed (no timestamp) so other devices get it', async () => {
    signedIn();
    localStorage.setItem(BANK_KEY, JSON.stringify(remoteBank));
    drive.findFile.mockResolvedValue('f1');
    drive.readJsonFile.mockResolvedValue({ resetAt: 0, progress: {}, bank: { updatedAt: 0, subjects: remoteBank } });
    await syncNow();
    const uploaded = drive.updateJsonFile.mock.calls[0][2];
    expect(uploaded.bank.updatedAt).toBe(1);
    expect(uploaded.bank.subjects[0].id).toBe('m1');
  });

  it('an expired session leaves the changes pending and tells the user', async () => {
    signedIn();
    drive.findFile.mockRejectedValue(new drive.DriveError(401));
    await syncNow();
    expect(token).toBeNull();
    expect(document.querySelector('.toast-error')).not.toBeNull();
    expect(document.getElementById('btnSync').classList.contains('is-pending')).toBe(true);
  });

  it('answering after the Google session expired marks the sync as pending instead of failing', async () => {
    drive.findFile.mockResolvedValue(null);
    await connectOrSync();
    token = null;
    recordAnswer('q9', true);
    expect(document.getElementById('btnSync').classList.contains('is-pending')).toBe(true);
    expect(drive.findFile).toHaveBeenCalledTimes(1);
  });

  it('without signing in, answers are not saved and only the sign-in options show', () => {
    recordAnswer('q1', true);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(document.getElementById('btnSignIn').hidden).toBe(false);
    expect(document.getElementById('menuUseMine').hidden).toBe(true);
    expect(document.getElementById('btnSync').hidden).toBe(true);
  });

  it('signing out removes the data from this device (it stays in Drive)', async () => {
    signedIn();
    localStorage.setItem(BANK_KEY, JSON.stringify(remoteBank));
    localStorage.setItem(STORAGE_KEY, '{"q1":{"ok":1}}');
    await disconnectSync();
    expect(localStorage.getItem(BANK_KEY)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem(SYNC_KEY))).toMatchObject({ connected: false, email: '' });
  });
});
