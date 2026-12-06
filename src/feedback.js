// Toasts and custom dialogs: they replace alert(), confirm() and prompt(),
// which block the page, cannot be styled and don't fit the design.
import { $, h } from './dom.js';
import { t } from './i18n/index.js';

const TOAST_MS = { info: 4000, success: 4000, error: 8000 };

// Native <dialog> with a fallback for environments that don't implement it (e.g. jsdom in tests)
const isOpen = dialog => dialog.hasAttribute('open');
function showModal(dialog) {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}
function hideModal(dialog) {
  if (typeof dialog.close === 'function') dialog.close();
  else {
    dialog.removeAttribute('open');
    dialog.dispatchEvent(new Event('close'));
  }
}

/**
 * Shows a non-blocking notification. "error" toasts are announced immediately (role="alert").
 * @param {string} message
 * @param {{ type?: 'info'|'success'|'error', duration?: number }} [options]
 */
export function toast(message, { type = 'info', duration = TOAST_MS[type] } = {}) {
  const container = $('toasts');
  const close = h('button', { type: 'button', class: 'toast-close', 'aria-label': t('toast.close') }, '×');
  const el = h(
    'div',
    { class: `toast toast-${type}`, role: type === 'error' ? 'alert' : 'status' },
    h('span', { class: 'toast-msg' }, message),
    close
  );
  const remove = () => el.remove();
  close.addEventListener('click', remove);
  container.append(el);
  if (duration > 0) setTimeout(remove, duration);
  return el;
}

/**
 * Opens the app dialog and resolves with the button pressed (true = accept).
 * Uses the native <dialog>: traps focus, closes with Esc and returns focus to the previous element.
 */
function openDialog({
  title,
  message = '',
  body = null,
  okText = t('dialog.ok'),
  cancelText = t('dialog.cancel'),
  danger = false,
  focus = 'ok',
  wide = false
}) {
  const dialog = $('appDialog');
  const okBtn = $('appDialogOk');
  const cancelBtn = $('appDialogCancel');
  const previousFocus = document.activeElement;

  $('appDialogTitle').textContent = title;
  $('appDialogMsg').textContent = message;
  $('appDialogMsg').hidden = !message;
  $('appDialogBody').replaceChildren(...(body ? [body] : []));
  okBtn.textContent = okText;
  okBtn.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
  cancelBtn.textContent = cancelText;
  cancelBtn.hidden = cancelText === null;
  dialog.classList.toggle('is-wide', wide);

  return new Promise(resolve => {
    const form = dialog.querySelector('form');
    let settled = false;
    const finish = accepted => {
      if (settled) return;
      settled = true;
      form.removeEventListener('submit', onSubmit);
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onClose);
      if (isOpen(dialog)) hideModal(dialog);
      previousFocus?.focus?.({ preventScroll: true });
      resolve(accepted);
    };
    const onSubmit = event => {
      event.preventDefault();
      finish(event.submitter !== cancelBtn);
    };
    const onCancel = event => {
      event.preventDefault();
      finish(false);
    };
    // Closing it from outside (e.g. the exam time runs out) counts as cancelling
    const onClose = () => finish(false);
    form.addEventListener('submit', onSubmit);
    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('close', onClose);

    showModal(dialog);
    const target = focus === 'cancel' ? cancelBtn : body?.querySelector('input, textarea') || okBtn;
    target.focus();
    if (target.select) target.select();
  });
}

/** Asks for confirmation. With danger:true the main button is red and focus starts on "Cancel". */
export function confirmDialog({
  title,
  message,
  okText = t('dialog.ok'),
  cancelText = t('dialog.cancel'),
  danger = false
}) {
  return openDialog({ title, message, okText, cancelText, danger, focus: danger ? 'cancel' : 'ok' });
}

/** Asks for some text. Resolves with the text (may be "") or null if cancelled. */
export async function promptDialog({
  title,
  message,
  label,
  placeholder = '',
  initial = '',
  okText = t('dialog.save')
}) {
  const field = h('textarea', { id: 'appDialogField', class: 'search-input dialog-field', rows: 3, placeholder });
  field.value = initial;
  const body = h('div', {}, h('label', { class: 'form-label', for: 'appDialogField' }, label), field);
  const accepted = await openDialog({ title, message, body, okText });
  return accepted ? field.value : null;
}

/** Shows selected text to copy by hand (when the clipboard is not available). */
export function showTextDialog({ title, message, text }) {
  const field = h('textarea', {
    id: 'appDialogField',
    class: 'search-input dialog-field',
    rows: 8,
    readonly: true,
    'aria-label': title
  });
  field.value = text;
  return openDialog({ title, message, body: field, okText: t('dialog.close'), cancelText: null });
}

/** Shows read-only content (e.g. the help) with a single "Close" button. */
export function showContentDialog({ title, body }) {
  return openDialog({ title, body, okText: t('dialog.close'), cancelText: null, wide: true });
}

/** Closes the open dialog, if any, as if it were cancelled. */
export function closeDialog() {
  const dialog = $('appDialog');
  if (isOpen(dialog)) hideModal(dialog);
}
