// ==========================================
// VIEW 5: BANK BROWSER
// ==========================================
import { LETTERS } from '../config.js';
import { unitsOf } from '../core/bank.js';
import { escapeHtml } from '../core/utils.js';
import { getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, showView } from './nav.js';
import { copyReports, reportQuestion } from './quiz.js';

export function openBank(subjId) {
  state.currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('bankSubjTitle').textContent = subj.name;
  document.getElementById('bankSearch').value = '';
  document.getElementById('bankUnitSel').value = 'all';
  document.getElementById('bankStatusSel').value = 'all';

  const catSel = document.getElementById('bankCatSel');
  const cats = [...new Set(subj.questions.map(q => q.category))];
  catSel.innerHTML = '<option value="all">Todos los tipos</option>' + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  document.getElementById('bankUnitSel').innerHTML = '<option value="all">Todas las unidades</option>' +
    unitsOf(subj).map(u => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join('');

  state.bankHideAnswers = false;
  document.getElementById('btnToggleBankAns').textContent = 'Ocultar respuestas';
  renderBank();
  showView('view-bank');
}

export function toggleBankAnswers() {
  state.bankHideAnswers = !state.bankHideAnswers;
  document.getElementById('btnToggleBankAns').textContent = state.bankHideAnswers ? 'Mostrar respuestas' : 'Ocultar respuestas';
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
  document.getElementById('bankCountLabel').innerHTML = `Mostrando ${filtered.length} de ${subj.questions.length} preguntas únicas` +
    (nRep ? ` · ${nRep} con aviso de error <button class="btn btn-secondary btn-sm" style="margin-left:8px;" onclick="copyReports()">Copiar avisos</button>` : '');
  const list = document.getElementById('bankList');
  list.innerHTML = '';

  filtered.forEach((q, idx) => {
    const st = getQStat(q.id);
    const card = document.createElement('div');
    card.className = 'review-item bank-card' + (state.bankHideAnswers ? ' hide-answers' : '');

    const optsHtml = q.options.map((opt, oi) =>
      `<div class="bank-opt ${oi === q.correct ? 'is-correct' : ''}"><strong>${LETTERS[oi]})</strong> ${escapeHtml(opt)}${oi === q.correct ? ' ✓' : ''}</div>`
    ).join('');

    const expHtml = q.explanation
      ? `<div class="feedback-exp bank-exp" style="margin-top:10px;"><strong>${escapeHtml(q.reference || 'Justificación')}:</strong> ${escapeHtml(q.explanation)}</div>`
      : '';

    const statusBadge = st.last === 'ok'
      ? '<span class="badge badge-success">✓ Dominada</span>'
      : (st.last === 'err' ? '<span class="badge badge-danger">✗ Fallada</span>' : '<span class="badge">Nueva</span>');

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
        <div class="pill-row">
          <span class="badge badge-accent">${escapeHtml(q.unit)}</span>
          <span class="badge">${escapeHtml(q.category)}</span>
          ${statusBadge}
        </div>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-secondary btn-sm" onclick="if (reportQuestion('${q.id}')) renderBank()">${st.reported ? 'Quitar aviso' : 'Avisar'}</button>
          <button class="btn btn-secondary btn-sm" onclick="this.closest('.bank-card').classList.toggle('hide-answers')">Ver/ocultar</button>
        </div>
      </div>
      <div style="font-weight:600; margin-bottom:10px;">${idx + 1}. ${escapeHtml(q.stem)}</div>
      ${optsHtml}
      ${expHtml}
      ${st.reported ? `<div class="report-note">Tu aviso: ${escapeHtml(st.reported)}</div>` : ''}
    `;
    list.appendChild(card);
  });
}
