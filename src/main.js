// Punto de entrada de la aplicación (Vite)
import './styles.css';
import { THEME_KEY } from './config.js';
import { state } from './state.js';
import { loadBank } from './io.js';
import { loadProgress } from './progress-store.js';
import { applyTheme } from './views/nav.js';
import { renderHome } from './views/home.js';
import './keyboard.js';
import { confirmResetAll, exportProgressBackup, importBankFile, importProgressBackup, resetToDemoBank } from './io.js';
import { openBank, renderBank, toggleBankAnswers } from './views/bank.js';
import { goHome, toggleTheme } from './views/nav.js';
import { confirmExitQuiz, copyReports, nextQuestion, prevQuestion, reportCurrent, reportQuestion, startQuiz, toggleFlagCurrent } from './views/quiz.js';
import { finishQuiz, renderReview, retryWrongQuestions } from './views/results.js';
import { openConfig, setCfgCount, setCfgFilter, setCfgMode, setCfgPenalty, setCfgTime } from './views/setup.js';
import { openStats, startSmartFromStats } from './views/stats.js';

// Estado inicial
const { bank, custom } = loadBank();
state.subjects = bank;
state.isCustomBank = custom;
state.progress = loadProgress();

// Puente temporal: el HTML aún usa onclick="..." y necesita estas funciones en window.
// Se eliminará en el siguiente paso, al pasar a addEventListener.
Object.assign(window, {
  state,
  confirmExitQuiz,
  confirmResetAll,
  copyReports,
  exportProgressBackup,
  finishQuiz,
  goHome,
  importBankFile,
  importProgressBackup,
  nextQuestion,
  openBank,
  openConfig,
  openStats,
  prevQuestion,
  renderBank,
  renderReview,
  reportCurrent,
  reportQuestion,
  resetToDemoBank,
  retryWrongQuestions,
  setCfgCount,
  setCfgFilter,
  setCfgMode,
  setCfgPenalty,
  setCfgTime,
  startQuiz,
  startSmartFromStats,
  toggleBankAnswers,
  toggleFlagCurrent,
  toggleTheme
});

applyTheme(localStorage.getItem(THEME_KEY) || 'light');
renderHome();

// Banco activo en la cabecera
if (state.isCustomBank) {
  const n = state.subjects.length;
  document.getElementById('bankLabel').textContent = `Banco importado · ${n} ${n === 1 ? 'asignatura' : 'asignaturas'}`;
  document.getElementById('btnDemoBank').hidden = false;
}
