// "My data" menu in the header (disclosure pattern: a button with aria-expanded that shows a panel).
// It groups everything about saving, moving and resetting data, each option with a one-line explanation.
import { $ } from '../dom.js';

const isOpen = () => !$('dataMenu').hidden;

export function openDataMenu() {
  $('dataMenu').hidden = false;
  $('btnDataMenu').setAttribute('aria-expanded', 'true');
  $('dataMenu').querySelector('.data-menu-item:not([hidden])')?.focus();
}

export function closeDataMenu({ returnFocus = false } = {}) {
  if (!isOpen()) return;
  $('dataMenu').hidden = true;
  $('btnDataMenu').setAttribute('aria-expanded', 'false');
  if (returnFocus) $('btnDataMenu').focus();
}

export function toggleDataMenu() {
  if (isOpen()) closeDataMenu();
  else openDataMenu();
}

/** Closes the menu with Esc, when clicking outside it, and when focus leaves it. */
export function bindDataMenu() {
  const wrap = $('dataMenu').parentElement;
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      closeDataMenu({ returnFocus: true });
    }
  });
  document.addEventListener('click', event => {
    if (isOpen() && !wrap.contains(event.target)) closeDataMenu();
  });
  wrap.addEventListener('focusout', event => {
    if (isOpen() && event.relatedTarget && !wrap.contains(event.relatedTarget)) closeDataMenu();
  });
}
