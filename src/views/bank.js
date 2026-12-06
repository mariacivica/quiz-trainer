// ==========================================
// VIEW 5: BANK BROWSER
// ==========================================
import { LETTERS } from '../config.js';
import { unitsOf } from '../core/bank.js';
import { h, render } from '../dom.js';
import { getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, showView } from './nav.js';

export function openBank(subjId) {
  state.currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('bankSubjTitle').textContent = subj.name;
  document.getElementById('bankSearch').value = '';
  document.getElementById('bankUnitSel').value = 'all';
  document.getElementById('bankStatusSel').value = 'all';

  const catSel = document.getElementById('bankCatSel');
  const cats = [...new Set(subj.questions.map(q => q.category))];
  const option = v => h('option', { value: v }, v);
  render(catSel, h('option', { value: 'all' }, 'Todos los tipos'), cats.map(option));
  render('bankUnitSel', h('option', { value: 'all' }, 'Todas las unidades'), unitsOf(subj).map(option));

  state.bankHideAnswers = false;
  document.getElementById('btnToggleBankAns').textContent = 'Ocultar respuestas';
  renderBank();
  showView('view-bank');
}

export function toggleBankAnswers() {
  state.bankHideAnswers = !state.bankHideAnswers;
  document.getElementById('btnToggleBankAns').textContent = state.bankHideAnswers
    ? 'Mostrar respuestas'
    : 'Ocultar respuestas';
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
    `Mostrando ${filtered.length} de ${subj.questions.length} preguntas únicas`,
    nRep > 0 && ` · ${nRep} con aviso de error `,
    nRep > 0 &&
      h(
        'button',
        { type: 'button', class: 'btn btn-secondary btn-sm ml-8', dataset: { action: 'copy-reports' } },
        'Copiar avisos'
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
      ? h('span', { class: 'badge badge-success' }, '✓ Dominada')
      : st.last === 'err'
        ? h('span', { class: 'badge badge-danger' }, '✗ Fallada')
        : h('span', { class: 'badge' }, 'Nueva');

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
          st.reported ? 'Quitar aviso' : 'Avisar'
        ),
        h(
          'button',
          { type: 'button', class: 'btn btn-secondary btn-sm', dataset: { action: 'toggle-card-answers' } },
          'Ver/ocultar'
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
        h('strong', {}, `${q.reference || 'Justificación'}:`),
        ` ${q.explanation}`
      ),
    st.reported && h('div', { class: 'report-note' }, `Tu aviso: ${st.reported}`)
  );
}
