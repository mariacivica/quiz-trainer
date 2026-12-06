// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { toast, confirmDialog, promptDialog, closeDialog } from '../src/feedback.js';

beforeEach(() => {
  document.body.innerHTML = `
    <div id="toasts"></div>
    <dialog id="appDialog"><form method="dialog">
      <h2 id="appDialogTitle"></h2><p id="appDialogMsg"></p><div id="appDialogBody"></div>
      <button type="submit" id="appDialogOk">Aceptar</button>
      <button type="submit" id="appDialogCancel">Cancelar</button>
    </form></dialog>`;
});

const click = id => document.getElementById(id).click();

describe('toast', () => {
  it('muestra el mensaje como texto; los errores usan role="alert"', () => {
    toast('<b>hola</b>', { type: 'error', duration: 0 });
    const el = document.querySelector('.toast');
    expect(el.getAttribute('role')).toBe('alert');
    expect(el.querySelector('b')).toBeNull();
    expect(el.textContent).toContain('<b>hola</b>');
  });

  it('se puede cerrar con su botón', () => {
    toast('Guardado', { type: 'success', duration: 0 });
    document.querySelector('.toast-close').click();
    expect(document.querySelector('.toast')).toBeNull();
  });
});

describe('confirmDialog', () => {
  it('resuelve true al aceptar y false al cancelar', async () => {
    const accepted = confirmDialog({ title: '¿Seguro?', message: 'Texto' });
    expect(document.getElementById('appDialogTitle').textContent).toBe('¿Seguro?');
    click('appDialogOk');
    await expect(accepted).resolves.toBe(true);

    const cancelled = confirmDialog({ title: '¿Seguro?' });
    click('appDialogCancel');
    await expect(cancelled).resolves.toBe(false);
  });

  it('cerrar el diálogo desde fuera cuenta como cancelar', async () => {
    const pending = confirmDialog({ title: '¿Salir?' });
    closeDialog();
    await expect(pending).resolves.toBe(false);
  });

  it('en acciones peligrosas el foco empieza en "Cancelar"', () => {
    confirmDialog({ title: '¿Borrar?', danger: true });
    expect(document.activeElement.id).toBe('appDialogCancel');
  });
});

describe('promptDialog', () => {
  it('devuelve el texto escrito o null si se cancela', async () => {
    const answer = promptDialog({ title: 'Aviso', label: '¿Qué pasa?' });
    document.getElementById('appDialogField').value = 'Errata en la B';
    click('appDialogOk');
    await expect(answer).resolves.toBe('Errata en la B');

    const cancelled = promptDialog({ title: 'Aviso', label: '¿Qué pasa?' });
    click('appDialogCancel');
    await expect(cancelled).resolves.toBeNull();
  });
});
