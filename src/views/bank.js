// Question bank view: search, filters and question cards
import { LETTERS } from '../config.js';
import { unitsOf } from '../core/bank.js';
import { h, render } from '../dom.js';
import { t } from '../i18n/index.js';
import { getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, showView } from './nav.js';

export function openBank(subjId) {
  state.currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('bankSubjTitle').textContent = subj.name;
  document.getElementById('bankSearch').value = '';
  document.getElementById('bankStatusSel').value = 'all';
  state.bankHideAnswers = false;
  renderBankControls({ reset: true });
  renderBank();
  showView('view-bank');
}

/** (Re)builds the unit/type selects and the answers toggle label, keeping the current selection unless reset. */
export function renderBankControls({ reset = false } = {}) {
  const subj = getSubject(state.currentSubjectId);
  const unitSel = document.getElementById('bankUnitSel');
  const catSel = document.getElementById('bankCatSel');
  const keep = { unit: reset ? 'all' : unitSel.value, cat: reset ? 'all' : catSel.value };
  const cats = [...new Set(subj.questions.map(q => q.category))];
  const option = v => h('option', { value: v }, v);
  render(catSel, h('option', { value: 'all' }, t('bank.allTypes')), cats.map(option));
  render(unitSel, h('option', { value: 'all' }, t('bank.allUnits')), unitsOf(subj).map(option));
  unitSel.value = keep.unit;
  catSel.value = keep.cat;
  document.getElementById('btnToggleBankAns').textContent = t(
    state.bankHideAnswers ? 'bank.showAnswers' : 'bank.hideAnswers'
  );
}

export function toggleBankAnswers() {
  state.bankHideAnswers = !state.bankHideAnswers;
  document.getElementById('btnToggleBankAns').textContent = t(
    state.bankHideAnswers ? 'bank.showAnswers' : 'bank.hideAnswers'
  );
  document.querySelectorAll('.bank-card').forEach(c => c.classList.toggle('hide-answers', state.bankHideAnswers));
}

export function renderBank() {
  const subj = getSubject(state.currentSubjectId);
  const query = document.getElementById('bankSearch').value.trim().toLowerCase();
  const unitF = document.getElementById('bankUnitSel').value;
  const catF = document.getElementById('bankCatSel').value;
  const statF = document.getElementById('bankStatusSel').value;

  const filtered = subj.questions.filter(q => {
    if (unitF !== 'all' && q.unit !== unitF) return false;
    if (catF !== 'all' && q.category !== catF) return false;
    const st = getQStat(q.id);
    if (statF === 'failed' && st.last !== 'err') return false;
    if (statF === 'mastered' && st.last !== 'ok') return false;
    if (statF === 'unseen' && st.last !== null) return false;
    if (statF === 'flagged' && !st.flagged) return false;
    if (statF === 'reported' && !st.reported) return false;
    if (query) {
      const hay = (q.stem + ' ' + q.options.join(' ') + ' ' + (q.explanation || '')).toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const nRep = subj.questions.filter(q => getQStat(q.id).reported).length;
  render(
    'bankCountLabel',
    t('bank.showing', { shown: filtered.length, total: subj.questions.length }),
    nRep > 0 && ` · ${t('bank.reportedCount', { count: nRep })} `,
    nRep > 0 &&
      h(
        'button',
        { type: 'button', class: 'btn btn-secondary btn-sm ml-8', dataset: { action: 'copy-reports' } },
        t('bank.copyReports')
      )
  );

  render(
    'bankList',
    filtered.map((q, idx) => bankCard(q, idx))
  );
}

function bankCard(q, idx) {
  const st = getQStat(q.id);
  const statusBadge =
    st.last === 'ok'
      ? h('span', { class: 'badge badge-success' }, `✓ ${t('bank.mastered')}`)
      : st.last === 'err'
        ? h('span', { class: 'badge badge-danger' }, `✗ ${t('bank.failed')}`)
        : h('span', { class: 'badge' }, t('bank.new'));

  return h(
    'article',
    { class: 'review-item bank-card' + (state.bankHideAnswers ? ' hide-answers' : '') },
    h(
      'div',
      { class: 'row row-between gap-8 mb-8' },
      h(
        'div',
        { class: 'pill-row' },
        h('span', { class: 'badge badge-accent' }, q.unit),
        h('span', { class: 'badge' }, q.category),
        statusBadge
      ),
      h(
        'div',
        { class: 'row gap-6' },
        h(
          'button',
          { type: 'button', class: 'btn btn-secondary btn-sm', dataset: { action: 'report-question', qid: q.id } },
          t(st.reported ? 'report.removeOk' : 'bank.report')
        ),
        h(
          'button',
          { type: 'button', class: 'btn btn-secondary btn-sm', dataset: { action: 'toggle-card-answers' } },
          t('bank.toggleCard')
        )
      )
    ),
    h('div', { class: 'question-text' }, `${idx + 1}. ${q.stem}`),
    q.options.map((opt, oi) =>
      h(
        'div',
        { class: 'bank-opt' + (oi === q.correct ? ' is-correct' : '') },
        h('strong', {}, `${LETTERS[oi]})`),
        ` ${opt}${oi === q.correct ? ' ✓' : ''}`
      )
    ),
    q.explanation &&
      h(
        'div',
        { class: 'feedback-exp bank-exp mt-10' },
        h('strong', {}, `${q.reference || t('quiz.explanation')}:`),
        ` ${q.explanation}`
      ),
    st.reported && h('div', { class: 'report-note' }, `${t('bank.yourReport')}: ${st.reported}`)
  );
}
