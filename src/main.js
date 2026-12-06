// App entry point (Vite)
import './styles/index.css';
import { LANG_KEY, THEME_KEY } from './config.js';
import { state } from './state.js';
import { loadProgress } from './progress-store.js';
import './keyboard.js';
import { bindEvents } from './actions.js';
import { toast } from './feedback.js';
import { DEFAULT_LANGUAGE, getLanguage, onLanguageChange, setLanguage, t } from './i18n/index.js';
import { isQuotaError, isStorageAvailable, readString, setStorageErrorHandler, writeValue } from './storage.js';
import { loadBank, loadDemoBank } from './io.js';
import { initSync, renderSyncButton } from './sync.js';
import { canSave } from './auth-state.js';
import { applyTheme, goHome } from './views/nav.js';
import { renderHome } from './views/home.js';
import { openConfig, updateConfigSummary } from './views/setup.js';
import { renderQuizQuestion } from './views/quiz.js';
import { renderResults } from './views/results.js';
import { renderBank, renderBankControls } from './views/bank.js';
import { renderStats } from './views/stats.js';

// Warn only once per session if the browser cannot save data (not on every answer)
let storageWarned = false;
setStorageErrorHandler(error => {
  if (storageWarned) return;
  storageWarned = true;
  toast(t(isQuotaError(error) ? 'storage.full' : 'storage.blocked'), { type: 'error', duration: 0 });
});

/** Header label: tagline for the sample bank, or the number of subjects of an imported bank. */
function renderBankLabel() {
  const label = document.getElementById('bankLabel');
  label.textContent = state.isCustomBank ? t('app.importedBank', { count: state.subjects.length }) : t('app.tagline');
  document.getElementById('btnDemoBank').hidden = !state.isCustomBank;
}

function syncLanguageSwitch(lang) {
  document.querySelectorAll('.lang-option').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.val === lang));
  });
}

/** Re-renders whatever is on screen after a language change, keeping the user's place. */
function rerenderCurrentView({ bankSwapped }) {
  const active = document.querySelector('.view.active')?.id;
  if (active === 'view-home') renderHome();
  if (active === 'view-config') {
    // The sample bank's unit names change with the language, so the selection must be rebuilt
    if (bankSwapped) openConfig(state.currentSubjectId, { moveFocus: false });
    else updateConfigSummary();
  }
  if (active === 'view-quiz' && state.session) renderQuizQuestion({ focus: 'none' });
  if (active === 'view-results') renderResults();
  if (active === 'view-bank') {
    renderBankControls({ reset: bankSwapped });
    renderBank();
  }
  if (active === 'view-stats') renderStats();
}

// Another bank was imported or the sample bank restored (io.js)
document.addEventListener('bankchange', renderBankLabel);

onLanguageChange(lang => {
  writeValue(LANG_KEY, lang);
  syncLanguageSwitch(lang);
  // The sample bank exists in both languages (same ids); an imported bank stays as it is
  let bankSwapped = false;
  if (!state.isCustomBank) {
    state.subjects = loadDemoBank(lang);
    bankSwapped = true;
  }
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
  renderBankLabel();
  renderSyncButton();
  rerenderCurrentView({ bankSwapped });
});

// Initial state
const lang = readString(LANG_KEY, DEFAULT_LANGUAGE);
if (canSave()) {
  const { bank, custom } = loadBank(lang);
  state.subjects = bank;
  state.isCustomBank = custom;
  state.progress = loadProgress();
} else {
  // Not signed in: only the sample questions, and answers are not kept after leaving
  state.subjects = loadDemoBank(lang);
  state.isCustomBank = false;
  state.progress = {};
}

bindEvents();
setLanguage(lang === 'en' ? 'en' : 'es');
syncLanguageSwitch(getLanguage());
if (!isStorageAvailable()) {
  toast(t('storage.unavailable'), { type: 'error', duration: 0 });
  storageWarned = true;
}
applyTheme(readString(THEME_KEY, 'light'));
renderBankLabel();
renderHome();
initSync({
  // Data from another device: refresh what is on screen (but never interrupt a test in progress)
  dataChanged: ({ bankChanged }) => {
    renderBankLabel();
    const active = document.querySelector('.view.active')?.id;
    if (active === 'view-quiz' || active === 'view-results') return;
    // A different bank may not contain the subject on screen, so go back to the subject list
    if (bankChanged) goHome();
    else rerenderCurrentView({ bankSwapped: false });
  }
});
