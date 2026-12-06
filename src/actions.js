// UI events: a single listener per event type (event delegation).
// Elements declare what they do with data-action="..." and, when needed, data-val / data-index / data-subject.
import { $ } from './dom.js';
import { setLanguage } from './i18n/index.js';
import { state } from './state.js';
import { canSave } from './auth-state.js';
import { confirmResetAll, importBankFile, importProgressBackup, resetToDemoBank } from './io.js';
import { connectOrSync, disconnectSync } from './sync.js';
import { goHome, toggleTheme } from './views/nav.js';
import { bindDataMenu, closeDataMenu, toggleDataMenu } from './views/menu.js';
import { dismissGettingStarted, downloadTemplate, openHelp, showGettingStartedAgain } from './views/help.js';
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
  // Header and navigation
  'go-home': () => goHome(),
  'toggle-theme': () => toggleTheme(),
  'set-language': el => setLanguage(el.dataset.val),
  // Own questions and progress need a signed-in account: otherwise these open Google sign-in
  'pick-progress-file': () => (canSave() ? $('importProgressFile').click() : connectOrSync()),
  'pick-bank-file': () => (canSave() ? $('importBankFile').click() : connectOrSync()),
  'reset-demo-bank': () => resetToDemoBank(),
  'reset-progress': () => canSave() && confirmResetAll(),
  'sync-drive': () => connectOrSync(),
  'disconnect-drive': () => disconnectSync(),
  'toggle-data-menu': () => toggleDataMenu(),
  'download-template': () => downloadTemplate(),

  // Help and getting started guide
  'open-help': el => openHelp(el.dataset.val),
  'dismiss-start': () => dismissGettingStarted(),
  'show-start': () => showGettingStartedAgain(),

  // Subjects
  'open-config': el => openConfig(subjectOf(el)),
  'open-bank': el => openBank(subjectOf(el)),
  'open-stats': el => openStats(subjectOf(el)),
  'smart-review': () => startSmartFromStats(),

  // Test setup
  'set-filter': el => setCfgFilter(el.dataset.val),
  'set-mode': el => setCfgMode(el.dataset.val),
  'set-penalty': el => setCfgPenalty(Number(el.dataset.val)),
  'set-time': el => setCfgTime(el.dataset.val === 'real' ? 'real' : Number(el.dataset.val)),
  'set-count': el => setCfgCount(Number(el.dataset.val)),
  'start-quiz': () => startQuiz(),

  // Test in progress
  'select-option': el => selectOption(Number(el.dataset.index)),
  'go-to-question': el => goToQuestion(Number(el.dataset.index)),
  'prev-question': () => prevQuestion(),
  'next-question': () => nextQuestion(),
  'toggle-flag': () => toggleFlagCurrent(),
  'report-current': () => reportCurrent(),
  'finish-quiz': () => finishQuiz(),
  'exit-quiz': () => confirmExitQuiz(),

  // Results
  'review-filter': el => renderReview(el.dataset.val),
  'retry-wrong': () => retryWrongQuestions(),

  // Question bank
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
    // Choosing an option of the "My data" menu closes it before running the action
    if (el.closest('#dataMenu')) closeDataMenu();
    const action = clickActions[el.dataset.action];
    if (action) action(el, event);
    else console.warn('Unknown action:', el.dataset.action);
  });

  bindDataMenu();
  $('importProgressFile').addEventListener('change', importProgressBackup);
  $('importBankFile').addEventListener('change', importBankFile);

  $('bankSearch').addEventListener('input', renderBank);
  ['bankUnitSel', 'bankCatSel', 'bankStatusSel'].forEach(id => $(id).addEventListener('change', renderBank));
}
