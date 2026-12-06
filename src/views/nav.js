// Theme, navigation between views and shared helpers
import { THEME_KEY } from '../config.js';
import { t } from '../i18n/index.js';
import { state } from '../state.js';
import { writeValue } from '../storage.js';
import { renderHome } from './home.js';
import { stopTimer } from './quiz.js';

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeBtn').textContent = t(theme === 'dark' ? 'theme.light' : 'theme.dark');
  writeValue(THEME_KEY, theme);
}
export function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}

export function showView(id, { moveFocus = true } = {}) {
  if (id !== 'view-quiz') document.title = t('app.title');
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.getElementById('btnHomeNav').hidden = id === 'view-home';
  window.scrollTo({ top: 0 });
  // Move focus to the new view so keyboard and screen reader users are not left behind
  if (moveFocus) document.getElementById(id).focus({ preventScroll: true });
}

export function goHome() {
  stopTimer();
  renderHome();
  showView('view-home');
}

export function getSubject(id) {
  return state.subjects.find(s => s.id === id);
}
