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
import { renderHome } from './views/home.js';
import { goHome } from './views/nav.js';

export function loadBank() {
  try {
    const saved = localStorage.getItem(BANK_KEY);
    if (saved) return { bank: validateBank(JSON.parse(saved)), custom: true };
  } catch (e) {
    console.warn('Banco guardado no válido, se usa el de ejemplo:', e);
  }
  return { bank: validateBank(structuredClone(DEMO_BANK)), custom: false };
}



export function importBankFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  file.text().then(text => {
    const bank = validateBank(JSON.parse(text));
    localStorage.setItem(BANK_KEY, JSON.stringify(bank));
    location.reload();
  }).catch(err => {
    alert('No se pudo importar el banco: ' + err.message);
  }).finally(() => { event.target.value = ''; });
}

export function resetToDemoBank() {
  if (!confirm('¿Volver al banco de ejemplo? Tu banco importado se quitará de este navegador (tu progreso se conserva).')) return;
  localStorage.removeItem(BANK_KEY);
  location.reload();
}

export function confirmResetAll() {
  if (confirm('¿Seguro que deseas borrar todo el historial de aciertos, fallos y preguntas marcadas?')) {
    state.progress = {};
    saveProgress();
    goHome();
  }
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
      alert('✓ Progreso importado y fusionado correctamente.');
    } catch (err) {
      alert('✗ No se pudo leer el archivo de progreso: ' + err.message);
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}
