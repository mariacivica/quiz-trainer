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
  it('shows the message as text; errors use role="alert"', () => {
    toast('<b>hola</b>', { type: 'error', duration: 0 });
    const el = document.querySelector('.toast');
    expect(el.getAttribute('role')).toBe('alert');
    expect(el.querySelector('b')).toBeNull();
    expect(el.textContent).toContain('<b>hola</b>');
  });

  it('can be closed with its button', () => {
    toast('Saved', { type: 'success', duration: 0 });
    document.querySelector('.toast-close').click();
    expect(document.querySelector('.toast')).toBeNull();
  });
});

describe('confirmDialog', () => {
  it('resolves true on accept and false on cancel', async () => {
    const accepted = confirmDialog({ title: 'Are you sure?', message: 'Text' });
    expect(document.getElementById('appDialogTitle').textContent).toBe('Are you sure?');
    click('appDialogOk');
    await expect(accepted).resolves.toBe(true);

    const cancelled = confirmDialog({ title: 'Are you sure?' });
    click('appDialogCancel');
    await expect(cancelled).resolves.toBe(false);
  });

  it('closing the dialog from outside counts as cancelling', async () => {
    const pending = confirmDialog({ title: 'Leave?' });
    closeDialog();
    await expect(pending).resolves.toBe(false);
  });

  it('for destructive actions focus starts on "Cancel"', () => {
    confirmDialog({ title: 'Delete?', danger: true });
    expect(document.activeElement.id).toBe('appDialogCancel');
  });
});

describe('promptDialog', () => {
  it('returns the typed text, or null when cancelled', async () => {
    const answer = promptDialog({ title: 'Report', label: 'What is wrong?' });
    document.getElementById('appDialogField').value = 'Typo in option B';
    click('appDialogOk');
    await expect(answer).resolves.toBe('Typo in option B');

    const cancelled = promptDialog({ title: 'Report', label: 'What is wrong?' });
    click('appDialogCancel');
    await expect(cancelled).resolves.toBeNull();
  });
});
