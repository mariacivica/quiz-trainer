// ==========================================
// VIEW 2: CONFIGURATOR
// ==========================================
import { SECONDS_PER_Q, SIM_QUESTIONS } from '../config.js';
import { shortUnit, unitsOf } from '../core/bank.js';
import { fmtTime } from '../core/utils.js';
import { $, h, render } from '../dom.js';
import { getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, showView } from './nav.js';

export function openConfig(subjId) {
  state.currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('configSubjTitle').textContent = subj.name;

  state.cfg.units = new Set(unitsOf(subj));
  const allCats = [...new Set(subj.questions.map(q => q.category))];
  state.cfg.categories = new Set(allCats);
  state.cfg.filter = 'all';

  // Chips de unidades y tipos: al menos uno debe quedar seleccionado
  const countBy = (key, value) => subj.questions.filter(q => q[key] === value).length;
  render('cfgUnits', unitsOf(subj).map(u => toggleChip(`${u} (${countBy('unit', u)})`, state.cfg.units, u)));

  const cGroup = $('cfgCatGroup');
  cGroup.dataset.hidden = allCats.length > 1 ? '0' : '1';
  cGroup.style.display = allCats.length > 1 ? 'block' : 'none';
  render('cfgCategories', allCats.length > 1
    ? allCats.map(cat => toggleChip(`${cat} (${countBy('category', cat)})`, state.cfg.categories, cat))
    : []);

  setCfgFilter('all');
  setCfgMode(state.cfg.mode);
  updateConfigSummary();
  showView('view-config');
}

function toggleChip(label, selectedSet, value) {
  const chip = h('div', { class: 'chip' + (selectedSet.has(value) ? ' selected' : '') }, label);
  chip.addEventListener('click', () => {
    if (selectedSet.has(value)) {
      if (selectedSet.size > 1) selectedSet.delete(value);
    } else {
      selectedSet.add(value);
    }
    chip.classList.toggle('selected', selectedSet.has(value));
    updateConfigSummary();
  });
  return chip;
}

export function setCfgFilter(val) {
  state.cfg.filter = val;
  document.querySelectorAll('#cfgFilter .chip').forEach(c => c.classList.toggle('selected', c.dataset.val === val));
  document.getElementById('smartHint').classList.toggle('show', val === 'smart');
  updateConfigSummary();
}
export function setCfgMode(mode) {
  state.cfg.mode = mode;
  document.getElementById('modeStudy').classList.toggle('selected', mode === 'study');
  document.getElementById('modeExam').classList.toggle('selected', mode === 'exam');
  document.getElementById('modeSim').classList.toggle('selected', mode === 'sim');
  document.getElementById('examOptionsBox').style.display = mode === 'exam' ? 'block' : 'none';
  // El simulacro oficial usa siempre todo el banco de las unidades elegidas
  const isSim = mode === 'sim';
  ['cfgCountGroup', 'cfgCatGroup'].forEach(id => {
    const el = document.getElementById(id);
    if (id === 'cfgCatGroup' && el.dataset.hidden === '1') { el.style.display = 'none'; return; }
    el.style.display = isSim ? 'none' : 'block';
  });
  document.getElementById('cfgFilter').closest('.form-group').style.display = isSim ? 'none' : 'block';
  updateConfigSummary();
}
export function setCfgTime(val) {
  state.cfg.time = val;
  document.querySelectorAll('#cfgTime .chip').forEach(c => c.classList.toggle('selected', c.dataset.val === String(val)));
  updateConfigSummary();
}
export function setCfgPenalty(val) {
  state.cfg.penalty = val;
  document.querySelectorAll('#cfgPenalty .chip').forEach(c => c.classList.toggle('selected', parseFloat(c.dataset.val) === val));
  updateConfigSummary();
}
export function setCfgCount(val) {
  state.cfg.count = val;
  document.querySelectorAll('#cfgCount .chip').forEach(c => c.classList.toggle('selected', parseInt(c.dataset.val) === val));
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
  document.getElementById('cfgAvailSub').textContent = `de ${pool.length} disponibles con estos filtros`;
  document.getElementById('btnStartQuiz').disabled = actualCount === 0;

  const pen = state.cfg.mode === 'exam' ? state.cfg.penalty : 0;
  const penText = pen === 0 ? 'Sin penalización' : `-${pen.toFixed(2)} por fallo`;
  const modeText = { study: 'Estudio', exam: 'Examen', sim: 'Simulacro oficial' }[state.cfg.mode];
  const limit = getTimeLimit(actualCount);
  const filterText = { all: 'Todas', smart: 'Repaso inteligente', unseen: 'Sin ver', unmastered: 'No dominadas', failed: 'Falladas', flagged: 'Marcadas' }[state.cfg.filter];
  const row = (label, value) => h('li', {}, h('span', {}, label), h('strong', {}, value));
  render('cfgSummaryList',
    row('Unidades', [...state.cfg.units].map(shortUnit).join(', ')),
    row('Modo', modeText),
    state.cfg.mode !== 'sim' && row('Selección', filterText),
    state.cfg.mode !== 'study' && row('Penalización', penText),
    state.cfg.mode !== 'study' && row('Tiempo', limit ? fmtTime(limit) : 'Sin límite'),
    row('Preguntas', actualCount)
  );
}
