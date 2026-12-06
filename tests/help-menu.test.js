// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { bindDataMenu, closeDataMenu, toggleDataMenu } from '../src/views/menu.js';
import { dismissGettingStarted, isStartDismissed, openHelp, renderGettingStarted } from '../src/views/help.js';
import { closeDialog } from '../src/feedback.js';

document.body.innerHTML = `
  <div class="data-menu-wrap">
    <button id="btnDataMenu" aria-expanded="false" aria-controls="dataMenu">My data</button>
    <div id="dataMenu" hidden>
      <button class="data-menu-item" hidden>Hidden option</button>
      <button class="data-menu-item" id="firstVisible">First visible</button>
    </div>
  </div>
  <button id="outside">Outside</button>
  <section id="gettingStarted" hidden></section>
  <dialog id="appDialog"><form method="dialog"><h2 id="appDialogTitle"></h2><p id="appDialogMsg"></p>
    <div id="appDialogBody"></div><button id="appDialogOk"></button><button id="appDialogCancel"></button></form></dialog>
  <div id="toasts"></div>`;
bindDataMenu();

beforeEach(() => {
  closeDataMenu();
  closeDialog();
  localStorage.clear();
});

describe('"My data" menu', () => {
  it('opens, focuses the first visible option and reports aria-expanded', () => {
    toggleDataMenu();
    expect(document.getElementById('dataMenu').hidden).toBe(false);
    expect(document.getElementById('btnDataMenu').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement.id).toBe('firstVisible');
  });

  it('closes with Escape and returns focus to the button', () => {
    toggleDataMenu();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.getElementById('dataMenu').hidden).toBe(true);
    expect(document.activeElement.id).toBe('btnDataMenu');
  });

  it('closes when clicking outside it', () => {
    toggleDataMenu();
    document.getElementById('outside').click();
    expect(document.getElementById('dataMenu').hidden).toBe(true);
  });
});

describe('getting started guide and help', () => {
  it('is shown until the user hides it, and stays hidden after reloading', () => {
    renderGettingStarted();
    expect(document.getElementById('gettingStarted').hidden).toBe(false);
    dismissGettingStarted();
    expect(document.getElementById('gettingStarted').hidden).toBe(true);
    expect(isStartDismissed()).toBe(true);
  });

  it('the help explains the main questions and offers the template', () => {
    openHelp('questions');
    const body = document.getElementById('appDialogBody');
    expect(body.querySelectorAll('.help-item').length).toBe(4);
    expect(body.querySelector('[data-action="download-template"]')).not.toBeNull();
    expect(body.querySelector('a[href*="README.es.md"]')).not.toBeNull();
  });
});
