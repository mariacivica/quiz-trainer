// Tema, navegación entre vistas y utilidades comunes
// Theme
import { THEME_KEY } from '../config.js';
import { state } from '../state.js';
import { writeValue } from '../storage.js';
import { renderHome } from './home.js';
import { stopTimer } from './quiz.js';

export function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  document.getElementById('themeBtn').textContent = t === 'dark' ? 'Modo claro' : 'Modo oscuro';
  writeValue(THEME_KEY, t);
}
export function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}

// Views
export function showView(id, { moveFocus = true } = {}) {
  if (id !== 'view-quiz') document.title = 'Repasa · Simulador de tests';
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.getElementById('btnHomeNav').style.display = id === 'view-home' ? 'none' : 'inline-flex';
  window.scrollTo({ top: 0 });
  // Lleva el foco a la vista nueva para que el teclado y los lectores de pantalla no se queden atrás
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
