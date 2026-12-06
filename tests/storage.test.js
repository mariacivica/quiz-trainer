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
  it('devuelve el valor por defecto si no existe la clave o el JSON está corrupto', () => {
    expect(readJSON('nada', { a: 1 })).toEqual({ a: 1 });
    localStorage.setItem('roto', '{no es json');
    expect(readJSON('roto', [])).toEqual([]);
  });

  it('lee y parsea lo guardado', () => {
    localStorage.setItem('k', JSON.stringify({ ok: 2 }));
    expect(readJSON('k', null)).toEqual({ ok: 2 });
  });
});

describe('writeValue', () => {
  it('guarda y devuelve true', () => {
    expect(writeValue('k', { a: 1 })).toBe(true);
    expect(localStorage.getItem('k')).toBe('{"a":1}');
  });

  it('si el almacenamiento está lleno no lanza: devuelve false y avisa al manejador', () => {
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
  it('detecta un almacenamiento bloqueado', () => {
    expect(isStorageAvailable()).toBe(true);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(isStorageAvailable()).toBe(false);
  });
});
