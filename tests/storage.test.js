// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readJSON, writeValue, isQuotaError, isStorageAvailable, setStorageErrorHandler } from '../src/storage.js';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  setStorageErrorHandler(() => {});
});

const quotaError = () => Object.assign(new Error('lleno'), { name: 'QuotaExceededError' });

describe('readJSON', () => {
  it('returns the fallback if the key is missing or the JSON is corrupt', () => {
    expect(readJSON('nada', { a: 1 })).toEqual({ a: 1 });
    localStorage.setItem('roto', '{no es json');
    expect(readJSON('roto', [])).toEqual([]);
  });

  it('reads and parses the stored value', () => {
    localStorage.setItem('k', JSON.stringify({ ok: 2 }));
    expect(readJSON('k', null)).toEqual({ ok: 2 });
  });
});

describe('writeValue', () => {
  it('stores the value and returns true', () => {
    expect(writeValue('k', { a: 1 })).toBe(true);
    expect(localStorage.getItem('k')).toBe('{"a":1}');
  });

  it('when storage is full it does not throw: returns false and notifies the handler', () => {
    const handler = vi.fn();
    setStorageErrorHandler(handler);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw quotaError();
    });
    expect(writeValue('k', { a: 1 })).toBe(false);
    expect(handler).toHaveBeenCalledOnce();
    expect(isQuotaError(handler.mock.calls[0][0])).toBe(true);
  });
});

describe('isStorageAvailable', () => {
  it('detects blocked storage', () => {
    expect(isStorageAvailable()).toBe(true);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(isStorageAvailable()).toBe(false);
  });
});
