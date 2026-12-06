import { describe, it, expect, vi, afterEach } from 'vitest';
import { DriveError, createJsonFile, findFile, readJsonFile, updateJsonFile } from '../src/drive.js';

const okJson = data => ({ ok: true, status: 200, json: async () => data });

afterEach(() => vi.unstubAllGlobals());

describe('drive client', () => {
  it('searches only in the hidden app folder and sends the token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okJson({ files: [{ id: 'f1' }] }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await findFile('tok', 'data.json')).toBe('f1');
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('spaces=appDataFolder');
    expect(options.headers.Authorization).toBe('Bearer tok');
  });

  it('returns null when the file does not exist yet', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson({ files: [] })));
    expect(await findFile('tok', 'data.json')).toBeNull();
  });

  it('creates the file inside appDataFolder', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okJson({ id: 'new' }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await createJsonFile('tok', 'data.json', { a: 1 })).toBe('new');
    const { method, body } = fetchMock.mock.calls[0][1];
    expect(method).toBe('POST');
    expect(body).toContain('"parents":["appDataFolder"]');
    expect(body).toContain('{"a":1}');
  });

  it('reads and updates the file content as JSON', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(okJson({ a: 1 }))
      .mockResolvedValueOnce(okJson({}));
    vi.stubGlobal('fetch', fetchMock);
    expect(await readJsonFile('tok', 'f1')).toEqual({ a: 1 });
    await updateJsonFile('tok', 'f1', { a: 2 });
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'PATCH', body: '{"a":2}' });
  });

  it('throws a DriveError that recognises an expired session', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    const error = await findFile('tok', 'x').catch(e => e);
    expect(error).toBeInstanceOf(DriveError);
    expect(error.isAuthError).toBe(true);
  });
});
