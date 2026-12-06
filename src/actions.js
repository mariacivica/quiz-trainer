// Eventos de la interfaz: un único listener por tipo de evento (delegación).
// Los elementos declaran qué hacen con data-action="..." y, si hace falta, data-val / data-index / data-subject.
import { $ } from './dom.js';
import { state } from './state.js';
import { confirmResetAll, exportProgressBackup, importBankFile, importProgressBackup, resetToDemoBank } from './io.js';
import { goHome, toggleTheme } from './views/nav.js';
import { openBank, renderBank, toggleBankAnswers } from './views/bank.js';
import { openConfig, setCfgCount, setCfgFilter, setCfgMode, setCfgPenalty, setCfgTime } from './views/setup.js';
import {
  confirmExitQuiz,
  copyReports,
  goToQuestion,
  nextQuestion,
  prevQuestion,
  reportCurrent,
  reportQuestion,
  selectOption,
  startQuiz,
  toggleFlagCurrent
} from './views/quiz.js';
import { finishQuiz, renderReview, retryWrongQuestions } from './views/results.js';
import { openStats, startSmartFromStats } from './views/stats.js';

const subjectOf = el => el.dataset.subject || state.currentSubjectId;

const clickActions = {
  // Cabecera y navegación
  'go-home': () => goHome(),
  'toggle-theme': () => toggleTheme(),
  'export-progress': () => exportProgressBackup(),
  'pick-progress-file': () => $('importProgressFile').click(),
  'pick-bank-file': () => $('importBankFile').click(),
  'reset-demo-bank': () => resetToDemoBank(),
  'reset-progress': () => confirmResetAll(),

  // Asignaturas
  'open-config': el => openConfig(subjectOf(el)),
  'open-bank': el => openBank(subjectOf(el)),
  'open-stats': el => openStats(subjectOf(el)),
  'smart-review': () => startSmartFromStats(),

  // Configuración del test
  'set-filter': el => setCfgFilter(el.dataset.val),
  'set-mode': el => setCfgMode(el.dataset.val),
  'set-penalty': el => setCfgPenalty(Number(el.dataset.val)),
  'set-time': el => setCfgTime(el.dataset.val === 'real' ? 'real' : Number(el.dataset.val)),
  'set-count': el => setCfgCount(Number(el.dataset.val)),
  'start-quiz': () => startQuiz(),

  // Test en curso
  'select-option': el => selectOption(Number(el.dataset.index)),
  'go-to-question': el => goToQuestion(Number(el.dataset.index)),
  'prev-question': () => prevQuestion(),
  'next-question': () => nextQuestion(),
  'toggle-flag': () => toggleFlagCurrent(),
  'report-current': () => reportCurrent(),
  'finish-quiz': () => finishQuiz(),
  'exit-quiz': () => confirmExitQuiz(),

  // Resultados
  'review-filter': el => renderReview(el.dataset.val),
  'retry-wrong': () => retryWrongQuestions(),

  // Banco de preguntas
  'toggle-bank-answers': () => toggleBankAnswers(),
  'toggle-card-answers': el => el.closest('.bank-card').classList.toggle('hide-answers'),
  'report-question': async el => {
    if (await reportQuestion(el.dataset.qid)) renderBank();
  },
  'copy-reports': () => copyReports()
};

export function bindEvents() {
  document.addEventListener('click', event => {
    const el = event.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const action = clickActions[el.dataset.action];
    if (action) action(el, event);
    else console.warn('Acción desconocida:', el.dataset.action);
  });

  $('importProgressFile').addEventListener('change', importProgressBackup);
  $('importBankFile').addEventListener('change', importBankFile);

  $('bankSearch').addEventListener('input', renderBank);
  ['bankUnitSel', 'bankCatSel', 'bankStatusSel'].forEach(id => $(id).addEventListener('change', renderBank));
}
