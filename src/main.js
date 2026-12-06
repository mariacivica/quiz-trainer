// Punto de entrada de la aplicación (Vite)
import './styles/index.css';
import { THEME_KEY } from './config.js';
import { state } from './state.js';
import { loadProgress } from './progress-store.js';
import { renderHome } from './views/home.js';
import './keyboard.js';
import { bindEvents } from './actions.js';
import { toast } from './feedback.js';
import { isQuotaError, isStorageAvailable, readString, setStorageErrorHandler } from './storage.js';
import { loadBank } from './io.js';
import { applyTheme } from './views/nav.js';

// Avisar una sola vez por sesión si no se puede guardar en el navegador (no repetir en cada respuesta)
let storageWarned = false;
setStorageErrorHandler(error => {
  if (storageWarned) return;
  storageWarned = true;
  toast(
    isQuotaError(error)
      ? 'El almacenamiento del navegador está lleno: tu progreso no se está guardando. Descarga una copia con "Guardar progreso".'
      : 'Este navegador no permite guardar datos (¿navegación privada?): tu progreso se perderá al cerrar. Descarga una copia con "Guardar progreso".',
    { type: 'error', duration: 0 }
  );
});

// Estado inicial
const { bank, custom } = loadBank();
state.subjects = bank;
state.isCustomBank = custom;
state.progress = loadProgress();

bindEvents();
if (!isStorageAvailable()) {
  toast('Este navegador no permite guardar datos: el progreso solo durará mientras tengas la página abierta.', {
    type: 'error',
    duration: 0
  });
  storageWarned = true;
}
applyTheme(readString(THEME_KEY, 'light'));
renderHome();

// Banco activo en la cabecera
if (state.isCustomBank) {
  const n = state.subjects.length;
  document.getElementById('bankLabel').textContent = `Banco importado · ${n} ${n === 1 ? 'asignatura' : 'asignaturas'}`;
  document.getElementById('btnDemoBank').hidden = false;
}
