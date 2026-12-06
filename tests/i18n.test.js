// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { es } from '../src/i18n/es.js';
import { en } from '../src/i18n/en.js';
import { setLanguage, t, translateDom, getLanguage } from '../src/i18n/index.js';

const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();

afterEach(() => setLanguage('es'));

describe('dictionaries', () => {
  it('Spanish and English have exactly the same keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
  });

  it('each translation uses the same placeholders as the Spanish text', () => {
    for (const key of Object.keys(es)) {
      expect(placeholders(en[key]), key).toEqual(placeholders(es[key]));
    }
  });

  it('every data-i18n key used in index.html exists', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    const keys = [
      ...[...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]),
      ...[...html.matchAll(/data-i18n-attr="([^"]+)"/g)].flatMap(m => m[1].split(';').map(p => p.split(':')[1]))
    ];
    expect(keys.length).toBeGreaterThan(50);
    expect(keys.filter(k => !(k in es))).toEqual([]);
  });
});

describe('t()', () => {
  it('uses Spanish by default and English after switching', () => {
    expect(getLanguage()).toBe('es');
    expect(t('nav.home')).toBe('Inicio');
    setLanguage('en');
    expect(t('nav.home')).toBe('Home');
    expect(document.documentElement.lang).toBe('en');
  });

  it('replaces placeholders and picks the _one form when count is 1', () => {
    setLanguage('en');
    expect(t('results.correct', { count: 3 })).toBe('3 correct');
    expect(t('finish.unanswered', { count: 1 })).toBe('You have 1 unanswered question.');
    expect(t('finish.unanswered', { count: 4 })).toBe('You have 4 unanswered questions.');
  });

  it('falls back to the key itself for unknown keys', () => {
    expect(t('does.not.exist')).toBe('does.not.exist');
  });

  it('translates static markup with data-i18n and data-i18n-attr', () => {
    document.body.innerHTML =
      '<button data-i18n="nav.home">Inicio</button><input data-i18n-attr="placeholder:bank.searchPlaceholder">';
    setLanguage('en');
    translateDom();
    expect(document.querySelector('button').textContent).toBe('Home');
    expect(document.querySelector('input').placeholder).toBe(en['bank.searchPlaceholder']);
  });
});
