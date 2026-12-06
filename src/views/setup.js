// ==========================================
// VIEW 2: CONFIGURATOR
// ==========================================
import { SECONDS_PER_Q, SIM_QUESTIONS } from '../config.js';
import { shortUnit, unitsOf } from '../core/bank.js';
import { escapeHtml, fmtTime } from '../core/utils.js';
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

  // Render Unit chips
  const uWrap = document.getElementById('cfgUnits');
  uWrap.innerHTML = '';
  unitsOf(subj).forEach(u => {
    const cnt = subj.questions.filter(q => q.unit === u).length;
    const el = document.createElement('div');
    el.className = 'chip selected';
    el.textContent = `${u} (${cnt})`;
    el.onclick = () => {
      if (state.cfg.units.has(u)) {
        if (state.cfg.units.size > 1) state.cfg.units.delete(u);
      } else {
        state.cfg.units.add(u);
      }
      el.classList.toggle('selected', state.cfg.units.has(u));
      updateConfigSummary();
    };
    uWrap.appendChild(el);
  });

  // Render Category chips
  const cGroup = document.getElementById('cfgCatGroup');
  const cWrap = document.getElementById('cfgCategories');
  cWrap.innerHTML = '';
  cGroup.dataset.hidden = allCats.length > 1 ? '0' : '1';
  if (allCats.length > 1) {
    cGroup.style.display = 'block';
    allCats.forEach(cat => {
      const cnt = subj.questions.filter(q => q.category === cat).length;
      const el = document.createElement('div');
      el.className = 'chip selected';
      el.textContent = `${cat} (${cnt})`;
      el.onclick = () => {
        if (state.cfg.categories.has(cat)) {
          if (state.cfg.categories.size > 1) state.cfg.categories.delete(cat);
        } else {
          state.cfg.categories.add(cat);
        }
        el.classList.toggle('selected', state.cfg.categories.has(cat));
        updateConfigSummary();
      };
      cWrap.appendChild(el);
    });
  } else {
    cGroup.style.display = 'none';
  }

  setCfgFilter('all');
  setCfgMode(state.cfg.mode);
  updateConfigSummary();
  showView('view-config');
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
  document.getElementById('cfgSummaryList').innerHTML = `
    <li><span>Unidades</span><strong>${[...state.cfg.units].map(u => escapeHtml(shortUnit(u))).join(', ')}</strong></li>
    <li><span>Modo</span><strong>${modeText}</strong></li>
    ${state.cfg.mode !== 'sim' ? `<li><span>Selección</span><strong>${filterText}</strong></li>` : ''}
    ${state.cfg.mode !== 'study' ? `<li><span>Penalización</span><strong>${penText}</strong></li>` : ''}
    ${state.cfg.mode !== 'study' ? `<li><span>Tiempo</span><strong>${limit ? fmtTime(limit) : 'Sin límite'}</strong></li>` : ''}
    <li><span>Preguntas</span><strong>${actualCount}</strong></li>
  `;
}
