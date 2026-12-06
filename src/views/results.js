// ==========================================
// VIEW 4: RESULTS
// ==========================================
import { LETTERS } from '../config.js';
import { computeScore } from '../core/scoring.js';
import { fmtTime } from '../core/utils.js';
import { announce, h, render, setPressed } from '../dom.js';
import { closeDialog, confirmDialog, toast } from '../feedback.js';
import { recordAnswer } from '../progress-store.js';
import { state } from '../state.js';
import { showView } from './nav.js';
import { startQuiz, stopTimer } from './quiz.js';

export async function finishQuiz(timeUp = false) {
  if (!state.session) return;
  const unanswered = state.session.items.filter(it => it.selectedIdx === null).length;
  if (!timeUp && state.session.mode !== 'study' && unanswered > 0) {
    const ok = await confirmDialog({
      title: '¿Entregar el test?',
      message:
        unanswered === 1 ? 'Te queda 1 pregunta sin contestar.' : `Te quedan ${unanswered} preguntas sin contestar.`,
      okText: 'Entregar y corregir',
      cancelText: 'Seguir respondiendo'
    });
    if (!ok || !state.session) return;
  }
  stopTimer();
  if (timeUp) closeDialog();
  if (timeUp)
    toast('Se ha acabado el tiempo: el examen se ha entregado automáticamente.', { type: 'info', duration: 8000 });

  // Save exam answers to state.progress if exam mode
  let ok = 0,
    err = 0,
    skip = 0;
  const unitStats = {};

  state.session.items.forEach(it => {
    const u = it.q.unit;
    if (!unitStats[u]) unitStats[u] = { ok: 0, total: 0 };
    unitStats[u].total++;

    if (it.selectedIdx === null) {
      skip++;
    } else {
      const isOk = it.options[it.selectedIdx].isCorrect;
      if (isOk) {
        ok++;
        unitStats[u].ok++;
      } else err++;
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
  announce(
    `Test corregido: ${grade10.toFixed(2)} sobre 10, ${passed ? 'aprobado' : 'necesita repaso'}. ${ok} aciertos, ${err} fallos y ${skip} sin contestar.`
  );

  document.getElementById('resTimeBadge').textContent =
    `Tiempo: ${fmtTime(state.session.elapsedSec)}` +
    (state.session.timeLimit ? ` de ${fmtTime(state.session.timeLimit)}` : '');
  const modeName = state.session.isSim
    ? 'Simulacro oficial (40 preguntas · 90 min)'
    : state.session.mode === 'exam'
      ? 'Modo Examen'
      : 'Modo Estudio';
  document.getElementById('resSubj').textContent = `${state.session.subjName} · ${modeName}`;
  document.getElementById('resOkCount').textContent = `✓ ${ok} aciertos`;
  document.getElementById('resErrCount').textContent = `✗ ${err} fallos`;
  document.getElementById('resSkipCount').textContent = `${skip} sin contestar`;

  // Unit breakdown
  render(
    'resUnitBreakdown',
    Object.keys(unitStats)
      .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
      .map(u => {
        const us = unitStats[u];
        const upct = Math.round((us.ok / us.total) * 100);
        return h(
          'div',
          { class: 'unit-box' },
          h('div', { class: 'u-title' }, u),
          h('div', { class: 'u-val' }, `${us.ok}/${us.total} `, h('span', { class: 'unit-pct' }, `(${upct}%)`))
        );
      })
  );

  document.getElementById('btnRetryWrong').hidden = err + skip === 0;
  renderReview('all');
  showView('view-results');
}

export function renderReview(filter) {
  document.querySelectorAll('#revFilterChips .chip').forEach(c => setPressed(c, c.dataset.val === filter));

  const items = state.session.items
    .map((it, idx) => ({ it, idx, isSkip: it.selectedIdx === null }))
    .map(r => ({ ...r, isOk: !r.isSkip && r.it.options[r.it.selectedIdx].isCorrect }))
    .filter(r => !(filter === 'wrong' && r.isOk) && !(filter === 'correct' && !r.isOk));

  render(
    'reviewContainer',
    items.length ? items.map(reviewItem) : h('div', { class: 'card empty-state' }, 'No hay preguntas en este filtro.')
  );
}

function reviewItem({ it, idx, isOk, isSkip }) {
  const [badgeCls, badgeTxt] = isOk
    ? ['badge-success', 'Correcta']
    : isSkip
      ? ['badge-warning', 'Sin contestar']
      : ['badge-danger', 'Incorrecta'];
  return h(
    'article',
    { class: 'review-item ' + (isOk ? 'rev-ok' : isSkip ? 'rev-skip' : 'rev-err') },
    h(
      'div',
      { class: 'pill-row mb-8' },
      h('span', { class: 'badge badge-accent' }, it.q.unit),
      h('span', { class: 'badge' }, it.q.category),
      h('span', { class: `badge ${badgeCls}` }, badgeTxt)
    ),
    h('div', { class: 'question-text' }, `${idx + 1}. ${it.q.stem}`),
    it.options.map((opt, oi) => {
      const chosenWrong = !opt.isCorrect && it.selectedIdx === oi;
      return h(
        'div',
        {
          class: 'bank-opt' + (opt.isCorrect ? ' is-correct' : '') + (chosenWrong ? ' is-wrong' : '')
        },
        h('strong', {}, `${LETTERS[oi]})`),
        ` ${opt.text}${opt.isCorrect ? ' ✓' : chosenWrong ? ' ✗ (Tu respuesta)' : ''}`
      );
    }),
    it.q.explanation &&
      h(
        'div',
        { class: 'feedback-exp mt-10' },
        h('strong', {}, `${it.q.reference || 'Justificación'}:`),
        ` ${it.q.explanation}`
      )
  );
}

export function retryWrongQuestions() {
  if (!state.session) return;
  const wrongQs = state.session.items
    .filter(it => it.selectedIdx === null || !it.options[it.selectedIdx].isCorrect)
    .map(it => it.q);
  if (wrongQs.length > 0) startQuiz(wrongQs);
}
