// Results view: mark, breakdown by unit and detailed review
import { LETTERS } from '../config.js';
import { computeScore } from '../core/scoring.js';
import { fmtTime } from '../core/utils.js';
import { announce, h, render, setPressed } from '../dom.js';
import { t } from '../i18n/index.js';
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
      title: t('finish.title'),
      message: t('finish.unanswered', { count: unanswered }),
      okText: t('finish.ok'),
      cancelText: t('finish.cancel')
    });
    if (!ok || !state.session) return;
  }
  stopTimer();
  if (timeUp) closeDialog();
  if (timeUp) toast(t('finish.timeUp'), { type: 'info', duration: 8000 });

  // Count results; in exam modes the answers are saved to the progress now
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
      return;
    }
    const isOk = it.options[it.selectedIdx].isCorrect;
    if (isOk) {
      ok++;
      unitStats[u].ok++;
    } else err++;
    if (state.session.mode !== 'study') recordAnswer(it.q.id, isOk);
  });

  const total = state.session.items.length;
  state.lastResult = {
    ok,
    err,
    skip,
    unitStats,
    ...computeScore({ ok, err, total, penalty: state.session.penalty }),
    elapsedSec: state.session.elapsedSec,
    timeLimit: state.session.timeLimit,
    isSim: state.session.isSim,
    mode: state.session.mode,
    subjName: state.session.subjName
  };
  state.reviewFilter = 'all';
  renderResults();
  const r = state.lastResult;
  announce(
    t('results.announce', {
      grade: r.grade10.toFixed(2),
      verdict: t(r.passed ? 'results.passedLower' : 'results.reviewLower'),
      ok,
      err,
      skip
    })
  );
  showView('view-results');
}

/** Renders the results view from state.lastResult (also used when the language changes). */
export function renderResults() {
  const r = state.lastResult;
  if (!r) return;
  const ring = document.getElementById('resRing');
  ring.style.setProperty('--pct', r.pct);
  ring.style.setProperty('--ring-color', r.passed ? 'var(--success)' : 'var(--danger)');
  document.getElementById('resGrade').textContent = r.grade10.toFixed(2);

  const passBadge = document.getElementById('resPassBadge');
  passBadge.className = 'badge ' + (r.passed ? 'badge-success' : 'badge-danger');
  passBadge.textContent = t(r.passed ? 'results.passed' : 'results.needsReview');

  document.getElementById('resTimeBadge').textContent = r.timeLimit
    ? t('results.timeOf', { time: fmtTime(r.elapsedSec), limit: fmtTime(r.timeLimit) })
    : t('results.time', { time: fmtTime(r.elapsedSec) });
  const modeName = t(r.isSim ? 'results.modeSim' : r.mode === 'exam' ? 'results.modeExam' : 'results.modeStudy');
  document.getElementById('resSubj').textContent = `${r.subjName} · ${modeName}`;
  document.getElementById('resOkCount').textContent = `✓ ${t('results.correct', { count: r.ok })}`;
  document.getElementById('resErrCount').textContent = `✗ ${t('results.wrong', { count: r.err })}`;
  document.getElementById('resSkipCount').textContent = t('results.skipped', { count: r.skip });

  render(
    'resUnitBreakdown',
    Object.keys(r.unitStats)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map(u => {
        const us = r.unitStats[u];
        const upct = Math.round((us.ok / us.total) * 100);
        return h(
          'div',
          { class: 'unit-box' },
          h('div', { class: 'u-title' }, u),
          h('div', { class: 'u-val' }, `${us.ok}/${us.total} `, h('span', { class: 'unit-pct' }, `(${upct}%)`))
        );
      })
  );

  document.getElementById('btnRetryWrong').hidden = r.err + r.skip === 0;
  renderReview(state.reviewFilter);
}

export function renderReview(filter) {
  state.reviewFilter = filter;
  document.querySelectorAll('#revFilterChips .chip').forEach(c => setPressed(c, c.dataset.val === filter));

  const items = state.session.items
    .map((it, idx) => ({ it, idx, isSkip: it.selectedIdx === null }))
    .map(r => ({ ...r, isOk: !r.isSkip && r.it.options[r.it.selectedIdx].isCorrect }))
    .filter(r => !(filter === 'wrong' && r.isOk) && !(filter === 'correct' && !r.isOk));

  render(
    'reviewContainer',
    items.length ? items.map(reviewItem) : h('div', { class: 'card empty-state' }, t('results.emptyFilter'))
  );
}

function reviewItem({ it, idx, isOk, isSkip }) {
  const [badgeCls, badgeTxt] = isOk
    ? ['badge-success', t('review.badgeCorrect')]
    : isSkip
      ? ['badge-warning', t('review.badgeSkipped')]
      : ['badge-danger', t('review.badgeWrong')];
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
        ` ${opt.text}${opt.isCorrect ? ' ✓' : chosenWrong ? ` ✗ (${t('review.yourAnswer')})` : ''}`
      );
    }),
    it.q.explanation &&
      h(
        'div',
        { class: 'feedback-exp mt-10' },
        h('strong', {}, `${it.q.reference || t('quiz.explanation')}:`),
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
