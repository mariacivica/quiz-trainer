// Import/export: question banks and progress backups
import { DEMO_BANKS } from './data/demo-bank.js';
import { BANK_KEY, STORAGE_KEY } from './config.js';
import { BankValidationError, validateBank } from './core/bank.js';
import { mergeProgress } from './core/progress.js';
import { saveProgress, writeMeta } from './progress-store.js';
import { state } from './state.js';
import { t } from './i18n/index.js';
import { confirmDialog, toast } from './feedback.js';
import { isQuotaError, readJSON, removeValue } from './storage.js';
import { renderHome } from './views/home.js';
import { goHome } from './views/nav.js';

/** Loads the imported bank, or the sample bank in the given language if there is none. */
export function loadBank(lang) {
  try {
    const saved = readJSON(BANK_KEY, null);
    if (saved) return { bank: validateBank(saved), custom: true };
  } catch (e) {
    console.warn('Saved bank is not valid, using the sample bank instead:', e);
  }
  return { bank: loadDemoBank(lang), custom: false };
}

/** The sample bank in Spanish or English (same ids, so progress is shared between languages). */
export function loadDemoBank(lang) {
  return validateBank(structuredClone(DEMO_BANKS[lang] || DEMO_BANKS.es));
}

/** Human-readable reason for a failed bank import, in the current language. */
export function describeImportError(err) {
  if (err instanceof SyntaxError) return t('import.invalidJson');
  if (err instanceof BankValidationError) return t(`import.${err.code}`, err.params);
  return err.message;
}

export function importBankFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  file
    .text()
    .then(text => {
      const bank = validateBank(JSON.parse(text));
      // Write directly (not via writeValue) so the import message can explain the exact reason
      try {
        // eslint-disable-next-line no-restricted-globals -- we need the specific error to explain it
        localStorage.setItem(BANK_KEY, JSON.stringify(bank));
      } catch (error) {
        throw new Error(t(isQuotaError(error) ? 'import.tooLarge' : 'import.storageBlocked'), { cause: error });
      }
      writeMeta({ bankUpdatedAt: Date.now() }); // the newest bank wins when syncing devices
      location.reload();
    })
    .catch(err => {
      toast(t('import.failed', { reason: describeImportError(err) }), { type: 'error' });
    })
    .finally(() => {
      event.target.value = '';
    });
}

export async function resetToDemoBank() {
  const ok = await confirmDialog({
    title: t('demo.title'),
    message: t('demo.message'),
    okText: t('demo.ok')
  });
  if (!ok) return;
  removeValue(BANK_KEY);
  writeMeta({ bankUpdatedAt: Date.now() });
  location.reload();
}

export async function confirmResetAll() {
  const ok = await confirmDialog({
    title: t('resetAll.title'),
    message: t('resetAll.message'),
    okText: t('resetAll.ok'),
    danger: true
  });
  if (!ok) return;
  state.progress = {};
  writeMeta({ resetAt: Date.now() }); // so synced devices discard their older answers too
  saveProgress();
  goHome();
  toast(t('resetAll.done'), { type: 'success' });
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
  a.download = `repasa-progress-${d}.json`;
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
      if (!incoming || typeof incoming !== 'object') throw new Error(t('progressImport.badFormat'));
      // Merge incoming with current state.progress so nothing is lost
      state.progress = mergeProgress(state.progress, incoming);
      saveProgress();
      renderHome();
      const n = Object.keys(incoming).length;
      toast(t('progressImport.done', { count: n }), { type: 'success' });
    } catch (err) {
      const reason = err instanceof SyntaxError ? t('import.invalidJson') : err.message;
      toast(t('progressImport.failed', { reason }), { type: 'error' });
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}
