// Minimal i18n layer: Spanish is the default language, English is optional.
// Static HTML uses data-i18n / data-i18n-attr; dynamic UI calls t().
import { es } from './es.js';
import { en } from './en.js';

export const LANGUAGES = { es, en };
export const DEFAULT_LANGUAGE = 'es';

let current = DEFAULT_LANGUAGE;
const listeners = new Set();

export function getLanguage() {
  return current;
}

/**
 * Translates a key. Placeholders such as {n} are replaced with values from `vars`.
 * If vars.count is given and a `<key>_one` entry exists, it is used when count === 1.
 * Falls back to Spanish, then to the key itself, so a missing string never breaks the UI.
 */
export function t(key, vars = {}) {
  const dict = LANGUAGES[current];
  const pluralKey = vars.count === 1 ? `${key}_one` : null;
  const template = (pluralKey && (dict[pluralKey] ?? es[pluralKey])) ?? dict[key] ?? es[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

/** Applies translations to static markup: data-i18n="key" and data-i18n-attr="attr:key;attr:key". */
export function translateDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-attr]').forEach(el => {
    el.dataset.i18nAttr.split(';').forEach(pair => {
      const [attr, key] = pair.split(':').map(s => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
}

/** Changes the language, updates <html lang> and the static markup, and notifies subscribers. */
export function setLanguage(lang) {
  if (!LANGUAGES[lang]) return;
  current = lang;
  document.documentElement.lang = lang;
  document.title = t('app.title');
  translateDom();
  listeners.forEach(fn => fn(lang));
}

/** Registers a callback to re-render dynamic views when the language changes. */
export function onLanguageChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
