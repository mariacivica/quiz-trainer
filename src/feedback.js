// Avisos (toasts) y diálogos propios: sustituyen a alert(), confirm() y prompt(),
// que bloquean la página, no se pueden personalizar y no encajan con el diseño.
import { $, h } from './dom.js';

const TOAST_MS = { info: 4000, success: 4000, error: 8000 };

// <dialog> nativo con alternativa para entornos que no lo implementan (p. ej. jsdom en los tests)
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
 * Muestra un aviso no bloqueante. Los de tipo "error" se anuncian de inmediato (role="alert").
 * @param {string} message
 * @param {{ type?: 'info'|'success'|'error', duration?: number }} [options]
 */
export function toast(message, { type = 'info', duration = TOAST_MS[type] } = {}) {
  const container = $('toasts');
  const close = h('button', { type: 'button', class: 'toast-close', 'aria-label': 'Cerrar aviso' }, '×');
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
 * Abre el diálogo de la app y resuelve con el botón pulsado (true = aceptar) y el valor del campo, si lo hay.
 * Usa <dialog> nativo: atrapa el foco, se cierra con Esc y devuelve el foco al elemento anterior.
 */
function openDialog({
  title,
  message = '',
  body = null,
  okText = 'Aceptar',
  cancelText = 'Cancelar',
  danger = false,
  focus = 'ok'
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
    // Si se cierra desde fuera (p. ej. se acaba el tiempo del examen), cuenta como cancelar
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

/** Pide confirmación. Con danger:true el botón principal es rojo y el foco empieza en "Cancelar". */
export function confirmDialog({ title, message, okText = 'Aceptar', cancelText = 'Cancelar', danger = false }) {
  return openDialog({ title, message, okText, cancelText, danger, focus: danger ? 'cancel' : 'ok' });
}

/** Pide un texto. Resuelve con el texto (puede ser "") o null si se cancela. */
export async function promptDialog({ title, message, label, placeholder = '', initial = '', okText = 'Guardar' }) {
  const field = h('textarea', { id: 'appDialogField', class: 'search-input dialog-field', rows: 3, placeholder });
  field.value = initial;
  const body = h('div', {}, h('label', { class: 'form-label', for: 'appDialogField' }, label), field);
  const accepted = await openDialog({ title, message, body, okText });
  return accepted ? field.value : null;
}

/** Muestra un texto seleccionado para copiarlo a mano (cuando el portapapeles no está disponible). */
export function showTextDialog({ title, message, text }) {
  const field = h('textarea', {
    id: 'appDialogField',
    class: 'search-input dialog-field',
    rows: 8,
    readonly: true,
    'aria-label': title
  });
  field.value = text;
  return openDialog({ title, message, body: field, okText: 'Cerrar', cancelText: null });
}

/** Cierra el diálogo abierto, si lo hay, como si se cancelara. */
export function closeDialog() {
  const dialog = $('appDialog');
  if (isOpen(dialog)) hideModal(dialog);
}
