// Importar/exportar: banco de preguntas y copias de progreso
// ==========================================
// BANCO DE PREGUNTAS: ejemplo incluido o importado por el usuario
// (validateBank, unitsOf y shortUnit están en core.js)
// ==========================================
import { DEMO_BANK } from './data/demo-bank.js';
import { BANK_KEY, STORAGE_KEY } from './config.js';
import { validateBank } from './core/bank.js';
import { mergeProgress } from './core/progress.js';
import { saveProgress } from './progress-store.js';
import { state } from './state.js';
import { confirmDialog, toast } from './feedback.js';
import { isQuotaError, readJSON, removeValue } from './storage.js';
import { renderHome } from './views/home.js';
import { goHome } from './views/nav.js';

export function loadBank() {
  try {
    const saved = readJSON(BANK_KEY, null);
    if (saved) return { bank: validateBank(saved), custom: true };
  } catch (e) {
    console.warn('Banco guardado no válido, se usa el de ejemplo:', e);
  }
  return { bank: validateBank(structuredClone(DEMO_BANK)), custom: false };
}

export function importBankFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  file
    .text()
    .then(text => {
      const bank = validateBank(JSON.parse(text));
      // Escritura directa (sin writeValue) para explicar el motivo concreto en el aviso de importación
      try {
        // eslint-disable-next-line no-restricted-globals -- necesitamos el error concreto para explicarlo
        localStorage.setItem(BANK_KEY, JSON.stringify(bank));
      } catch (error) {
        throw new Error(
          isQuotaError(error)
            ? 'el banco es demasiado grande para guardarlo en este navegador.'
            : 'este navegador no permite guardar datos.',
          { cause: error }
        );
      }
      location.reload();
    })
    .catch(err => {
      const reason = err instanceof SyntaxError ? 'el archivo no es un JSON válido.' : err.message;
      toast('No se pudo importar el banco: ' + reason, { type: 'error' });
    })
    .finally(() => {
      event.target.value = '';
    });
}

export async function resetToDemoBank() {
  const ok = await confirmDialog({
    title: '¿Volver al banco de ejemplo?',
    message: 'Tu banco importado se quitará de este navegador. Tu progreso se conserva.',
    okText: 'Volver al ejemplo'
  });
  if (!ok) return;
  removeValue(BANK_KEY);
  location.reload();
}

export async function confirmResetAll() {
  const ok = await confirmDialog({
    title: '¿Borrar todo tu progreso?',
    message:
      'Se perderán los aciertos, fallos, dudas marcadas y avisos de todas las asignaturas. No se puede deshacer: si quieres, descarga antes una copia con "Guardar progreso".',
    okText: 'Borrar progreso',
    danger: true
  });
  if (!ok) return;
  state.progress = {};
  saveProgress();
  goHome();
  toast('Progreso borrado.', { type: 'success' });
}

export function exportProgressBackup() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    storageKey: STORAGE_KEY,
    progress: state.progress
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `progreso_repasa_${d}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importProgressBackup(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      const incoming = parsed && parsed.progress ? parsed.progress : parsed;
      if (!incoming || typeof incoming !== 'object') throw new Error('Formato inválido');
      // Merge incoming with current state.progress so nothing is lost
      state.progress = mergeProgress(state.progress, incoming);
      saveProgress();
      renderHome();
      const n = Object.keys(incoming).length;
      toast(`Progreso importado: ${n} ${n === 1 ? 'pregunta fusionada' : 'preguntas fusionadas'} con el actual.`, {
        type: 'success'
      });
    } catch (err) {
      const reason = err instanceof SyntaxError ? 'no es un JSON válido.' : err.message;
      toast('No se pudo leer el archivo de progreso: ' + reason, { type: 'error' });
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}
