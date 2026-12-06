// ==========================================
// VIEW 4: RESULTS
// ==========================================
import { LETTERS } from '../config.js';
import { computeScore } from '../core/scoring.js';
import { escapeHtml, fmtTime } from '../core/utils.js';
import { recordAnswer } from '../progress-store.js';
import { state } from '../state.js';
import { showView } from './nav.js';
import { startQuiz, stopTimer } from './quiz.js';

export function finishQuiz(timeUp = false) {
  if (!state.session) return;
  const unanswered = state.session.items.filter(it => it.selectedIdx === null).length;
  if (!timeUp && state.session.mode !== 'study' && unanswered > 0) {
    if (!confirm(`Tienes ${unanswered} pregunta(s) sin contestar. ¿Quieres entregar y corregir el examen ahora?`)) {
      return;
    }
  }
  stopTimer();
  if (timeUp) alert('Se ha acabado el tiempo. El examen se ha entregado automáticamente.');

  // Save exam answers to state.progress if exam mode
  let ok = 0, err = 0, skip = 0;
  const unitStats = {};

  state.session.items.forEach(it => {
    const u = it.q.unit;
    if (!unitStats[u]) unitStats[u] = { ok: 0, total: 0 };
    unitStats[u].total++;

    if (it.selectedIdx === null) {
      skip++;
    } else {
      const isOk = it.options[it.selectedIdx].isCorrect;
      if (isOk) { ok++; unitStats[u].ok++; }
      else err++;
      if (state.session.mode !== 'study') {
        recordAnswer(it.q.id, isOk);
      }
    }
  });

  const total = state.session.items.length;
  const { grade10, pct, passed } = computeScore({ ok, err, total, penalty: state.session.penalty });

  const ring = document.getElementById('resRing');
  ring.style.setProperty('--pct', pct);
  ring.style.setProperty('--ring-color', passed ? 'var(--success)' : 'var(--danger)');
  document.getElementById('resGrade').textContent = grade10.toFixed(2);

  const passBadge = document.getElementById('resPassBadge');
  passBadge.className = 'badge ' + (passed ? 'badge-success' : 'badge-danger');
  passBadge.textContent = passed ? 'APROBADO' : 'NECESITA REPASO';

  document.getElementById('resTimeBadge').textContent = `Tiempo: ${fmtTime(state.session.elapsedSec)}` + (state.session.timeLimit ? ` de ${fmtTime(state.session.timeLimit)}` : '');
  const modeName = state.session.isSim ? 'Simulacro oficial (40 preguntas · 90 min)' : (state.session.mode === 'exam' ? 'Modo Examen' : 'Modo Estudio');
  document.getElementById('resSubj').textContent = `${state.session.subjName} · ${modeName}`;
  document.getElementById('resOkCount').textContent = `✓ ${ok} aciertos`;
  document.getElementById('resErrCount').textContent = `✗ ${err} fallos`;
  document.getElementById('resSkipCount').textContent = `${skip} sin contestar`;

  // Unit breakdown
  const ub = document.getElementById('resUnitBreakdown');
  ub.innerHTML = '';
  Object.keys(unitStats).sort().forEach(u => {
    const us = unitStats[u];
    const upct = Math.round((us.ok / us.total) * 100);
    const box = document.createElement('div');
    box.className = 'unit-box';
    box.innerHTML = `<div class="u-title">${u}</div><div class="u-val">${us.ok}/${us.total} <span style="font-size:0.85rem;color:var(--text-muted)">(${upct}%)</span></div>`;
    ub.appendChild(box);
  });

  document.getElementById('btnRetryWrong').style.display = (err + skip) > 0 ? 'inline-flex' : 'none';
  renderReview('all');
  showView('view-results');
}

export function renderReview(filter) {
  document.querySelectorAll('#revFilterChips .chip').forEach(c => c.classList.toggle('selected', c.dataset.val === filter));
  const wrap = document.getElementById('reviewContainer');
  wrap.innerHTML = '';

  let shown = 0;
  state.session.items.forEach((it, idx) => {
    const isSkip = it.selectedIdx === null;
    const isOk = !isSkip && it.options[it.selectedIdx].isCorrect;
    if (filter === 'wrong' && isOk) return;
    if (filter === 'correct' && !isOk) return;
    shown++;

    const corrIdx = it.options.findIndex(o => o.isCorrect);
    const div = document.createElement('div');
    div.className = 'review-item ' + (isOk ? 'rev-ok' : (isSkip ? 'rev-skip' : 'rev-err'));

    let optsHtml = it.options.map((opt, oi) => {
      let cls = 'bank-opt';
      let icon = '';
      if (opt.isCorrect) { cls += ' is-correct'; icon = ' ✓'; }
      else if (it.selectedIdx === oi) { cls += '" style="background:var(--danger-soft);border:1px solid var(--danger-border);'; icon = ' ✗ (Tu respuesta)'; }
      return `<div class="${cls}"><strong>${LETTERS[oi]})</strong> ${escapeHtml(opt.text)}${icon}</div>`;
    }).join('');

    let expHtml = it.q.explanation
      ? `<div class="feedback-exp" style="margin-top:10px;"><strong>${escapeHtml(it.q.reference || 'Justificación')}:</strong> ${escapeHtml(it.q.explanation)}</div>`
      : '';

    div.innerHTML = `
      <div class="pill-row" style="margin-bottom:8px;">
        <span class="badge badge-accent">${escapeHtml(it.q.unit)}</span>
        <span class="badge">${escapeHtml(it.q.category)}</span>
        <span class="badge ${isOk ? 'badge-success' : (isSkip ? 'badge-warning' : 'badge-danger')}">${isOk ? 'Correcta' : (isSkip ? 'Sin contestar' : 'Incorrecta')}</span>
      </div>
      <div style="font-weight:600; margin-bottom:10px;">${idx + 1}. ${escapeHtml(it.q.stem)}</div>
      ${optsHtml}
      ${expHtml}
    `;
    wrap.appendChild(div);
  });

  if (shown === 0) {
    wrap.innerHTML = `<div class="card" style="text-align:center; color:var(--text-muted);">No hay preguntas en este filtro.</div>`;
  }
}

export function retryWrongQuestions() {
  if (!state.session) return;
  const wrongQs = state.session.items
    .filter(it => it.selectedIdx === null || !it.options[it.selectedIdx].isCorrect)
    .map(it => it.q);
  if (wrongQs.length > 0) startQuiz(wrongQs);
}
