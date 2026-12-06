// Test setup view: units, question types, selection, mode and options
import { SECONDS_PER_Q, SIM_QUESTIONS } from '../config.js';
import { shortUnit, unitsOf } from '../core/bank.js';
import { fmtTime } from '../core/utils.js';
import { $, h, render, setPressed } from '../dom.js';
import { t } from '../i18n/index.js';
import { getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, showView } from './nav.js';

/** Opens the setup view for a subject. moveFocus:false keeps focus where it is (e.g. on the language switch). */
export function openConfig(subjId, { moveFocus = true } = {}) {
  state.currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('configSubjTitle').textContent = subj.name;

  state.cfg.units = new Set(unitsOf(subj));
  const allCats = [...new Set(subj.questions.map(q => q.category))];
  state.cfg.categories = new Set(allCats);
  state.cfg.filter = 'all';

  // Unit and type chips: at least one of each must stay selected
  const countBy = (key, value) => subj.questions.filter(q => q[key] === value).length;
  render(
    'cfgUnits',
    unitsOf(subj).map(u => toggleChip(`${u} (${countBy('unit', u)})`, state.cfg.units, u))
  );

  // With a single question type, the type filter adds nothing
  $('cfgCatGroup').dataset.single = allCats.length > 1 ? 'false' : 'true';
  render(
    'cfgCategories',
    allCats.length > 1
      ? allCats.map(cat => toggleChip(`${cat} (${countBy('category', cat)})`, state.cfg.categories, cat))
      : []
  );

  setCfgFilter('all');
  setCfgMode(state.cfg.mode);
  updateConfigSummary();
  showView('view-config', { moveFocus });
}

function toggleChip(label, selectedSet, value) {
  const chip = h(
    'button',
    {
      type: 'button',
      class: 'chip' + (selectedSet.has(value) ? ' selected' : ''),
      'aria-pressed': String(selectedSet.has(value))
    },
    label
  );
  chip.addEventListener('click', () => {
    if (selectedSet.has(value)) {
      if (selectedSet.size > 1) selectedSet.delete(value);
    } else {
      selectedSet.add(value);
    }
    setPressed(chip, selectedSet.has(value));
    updateConfigSummary();
  });
  return chip;
}

export function setCfgFilter(val) {
  state.cfg.filter = val;
  document.querySelectorAll('#cfgFilter .chip').forEach(c => setPressed(c, c.dataset.val === val));
  document.getElementById('smartHint').classList.toggle('show', val === 'smart');
  updateConfigSummary();
}
export function setCfgMode(mode) {
  state.cfg.mode = mode;
  document.querySelectorAll('.mode-card').forEach(c => setPressed(c, c.dataset.val === mode));
  $('examOptionsBox').hidden = mode !== 'exam';
  // The mock exam always draws from the whole bank of the chosen units
  const isSim = mode === 'sim';
  $('cfgCountGroup').hidden = isSim;
  $('cfgCatGroup').hidden = isSim || $('cfgCatGroup').dataset.single === 'true';
  $('cfgFilter').closest('.form-group').hidden = isSim;
  updateConfigSummary();
}
export function setCfgTime(val) {
  state.cfg.time = val;
  document.querySelectorAll('#cfgTime .chip').forEach(c => setPressed(c, c.dataset.val === String(val)));
  updateConfigSummary();
}
export function setCfgPenalty(val) {
  state.cfg.penalty = val;
  document.querySelectorAll('#cfgPenalty .chip').forEach(c => setPressed(c, parseFloat(c.dataset.val) === val));
  updateConfigSummary();
}
export function setCfgCount(val) {
  state.cfg.count = val;
  document.querySelectorAll('#cfgCount .chip').forEach(c => setPressed(c, parseInt(c.dataset.val, 10) === val));
  updateConfigSummary();
}

export function getFilteredPool() {
  const subj = getSubject(state.currentSubjectId);
  const isSim = state.cfg.mode === 'sim';
  return subj.questions.filter(q => {
    if (!state.cfg.units.has(q.unit)) return false;
    if (isSim) return true;
    if (state.cfg.categories.size > 0 && !state.cfg.categories.has(q.category)) return false;
    const st = getQStat(q.id);
    if (state.cfg.filter === 'unseen') return st.last === null;
    if (state.cfg.filter === 'failed') return st.last === 'err';
    if (state.cfg.filter === 'unmastered') return st.last !== 'ok';
    if (state.cfg.filter === 'flagged') return !!st.flagged;
    return true;
  });
}

export function getQuestionCount() {
  return state.cfg.mode === 'sim' ? SIM_QUESTIONS : state.cfg.count;
}

export function getTimeLimit(n) {
  if (state.cfg.mode === 'sim') return Math.round(SECONDS_PER_Q * n);
  if (state.cfg.mode === 'exam' && state.cfg.time === 'real') return Math.round(SECONDS_PER_Q * n);
  return 0;
}

export function updateConfigSummary() {
  const pool = getFilteredPool();
  const actualCount = Math.min(pool.length, getQuestionCount());
  document.getElementById('cfgAvailCount').textContent = actualCount;
  document.getElementById('cfgAvailSub').textContent = t('config.available', { count: pool.length });
  document.getElementById('btnStartQuiz').disabled = actualCount === 0;

  const pen = state.cfg.mode === 'exam' ? state.cfg.penalty : 0;
  const penText = pen === 0 ? t('summary.noPenalty') : t('summary.penalty', { value: pen.toFixed(2) });
  const modeText = t(`mode.${state.cfg.mode}`);
  const limit = getTimeLimit(actualCount);
  const filterText = t(`summary.filter.${state.cfg.filter}`);
  const row = (label, value) => h('li', {}, h('span', {}, label), h('strong', {}, value));
  render(
    'cfgSummaryList',
    row(t('summary.units'), [...state.cfg.units].map(shortUnit).join(', ')),
    row(t('summary.mode'), modeText),
    state.cfg.mode !== 'sim' && row(t('summary.selection'), filterText),
    state.cfg.mode !== 'study' && row(t('summary.penaltyLabel'), penText),
    state.cfg.mode !== 'study' && row(t('summary.time'), limit ? fmtTime(limit) : t('time.none')),
    row(t('summary.questions'), actualCount)
  );
}
