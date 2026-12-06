// Punto de entrada de la aplicación (Vite)
import './styles.css';
import { THEME_KEY } from './config.js';
import { state } from './state.js';
import { loadProgress } from './progress-store.js';
import { renderHome } from './views/home.js';
import './keyboard.js';
import { bindEvents } from './actions.js';
import { loadBank } from './io.js';
import { applyTheme } from './views/nav.js';

// Estado inicial
const { bank, custom } = loadBank();
state.subjects = bank;
state.isCustomBank = custom;
state.progress = loadProgress();

bindEvents();
applyTheme(localStorage.getItem(THEME_KEY) || 'light');
renderHome();

// Banco activo en la cabecera
if (state.isCustomBank) {
  const n = state.subjects.length;
  document.getElementById('bankLabel').textContent = `Banco importado · ${n} ${n === 1 ? 'asignatura' : 'asignaturas'}`;
  document.getElementById('btnDemoBank').hidden = false;
}
