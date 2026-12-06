// Quiz runner view: question, answers, feedback, question map and timer
import { LETTERS } from '../config.js';
import { reviewPriority } from '../core/scheduler.js';
import { fmtTime, shuffle } from '../core/utils.js';
import { $, announce, h, render } from '../dom.js';
import { t } from '../i18n/index.js';
import { confirmDialog, promptDialog, showTextDialog, toast } from '../feedback.js';
import { getQStat, recordAnswer, saveProgress, toggleFlagById } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, goHome, showView } from './nav.js';
import { finishQuiz } from './results.js';
import { getFilteredPool, getQuestionCount, getTimeLimit } from './setup.js';

export function startQuiz(customQuestions = null) {
  const subj = getSubject(state.currentSubjectId);
  const shuffleQ = document.getElementById('chkShuffleQ').checked;
  const shuffleOpts = document.getElementById('chkShuffleOpts').checked;

  const isSim = state.cfg.mode === 'sim' && !customQuestions;
  let pool = customQuestions ? customQuestions.slice() : getFilteredPool();
  if (!customQuestions && state.cfg.filter === 'smart' && !isSim) {
    // Smart review: take the highest-priority questions (random tie-break), then shuffle them
    const now = Date.now();
    const prio = q => reviewPriority(getQStat(q.id), now);
    pool = shuffle(pool)
      .sort((a, b) => prio(b) - prio(a))
      .slice(0, state.cfg.count);
    if (shuffleQ) pool = shuffle(pool);
  } else {
    if (shuffleQ || isSim) pool = shuffle(pool);
    if (!customQuestions) pool = pool.slice(0, getQuestionCount());
  }
  if (pool.length === 0) return;

  const items = pool.map(q => {
    let optOrder = q.options.map((text, origIdx) => ({ text, isCorrect: origIdx === q.correct }));
    if (shuffleOpts || isSim) optOrder = shuffle(optOrder);
    return {
      q,
      options: optOrder,
      selectedIdx: null,
      locked: false
    };
  });

  const mode = customQuestions && state.cfg.mode === 'sim' ? 'exam' : state.cfg.mode;
  state.session = {
    subjId: subj.id,
    subjName: subj.name,
    mode,
    isSim,
    penalty: mode === 'exam' ? state.cfg.penalty : 0,
    timeLimit: customQuestions ? 0 : getTimeLimit(items.length),
    items,
    idx: 0,
    startTime: Date.now(),
    elapsedSec: 0
  };

  document.getElementById('quizSubjLabel').textContent = subj.name;
  startTimer();
  renderQuizQuestion({ focus: 'none' });
  showView('view-quiz', { moveFocus: false });
  $('qStem').focus({ preventScroll: true });
}

export function startTimer() {
  stopTimer();
  const pill = document.getElementById('quizTimer');
  const update = () => {
    if (!state.session) return;
    state.session.elapsedSec = Math.floor((Date.now() - state.session.startTime) / 1000);
    if (state.session.timeLimit) {
      const left = state.session.timeLimit - state.session.elapsedSec;
      pill.textContent = t('quiz.timeLeft', { time: fmtTime(left) });
      pill.className = 'timer-pill countdown' + (left <= 300 ? ' urgent' : '');
      document.title = `${fmtTime(left)} · Repasa`;
      if (left <= 0) {
        state.session.elapsedSec = state.session.timeLimit;
        finishQuiz(true);
      }
    } else {
      pill.textContent = `${fmtTime(state.session.elapsedSec)}`;
      pill.className = 'timer-pill';
    }
  };
  update();
  state.timerInterval = setInterval(update, 1000);
}
export function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

/** Renders the current question. focus: 'stem' (question changed), 'option' (after answering) or 'none'. */
export function renderQuizQuestion({ focus = 'stem' } = {}) {
  const item = state.session.items[state.session.idx];
  const total = state.session.items.length;

  document.getElementById('quizProgressLabel').textContent = `${state.session.idx + 1} / ${total}`;
  const progressPct = Math.round(((state.session.idx + 1) / total) * 100);
  document.getElementById('quizProgressBar').style.width = `${progressPct}%`;
  const bar = $('quizProgress');
  bar.setAttribute('aria-valuenow', progressPct);
  bar.setAttribute('aria-valuetext', t('quiz.progressText', { n: state.session.idx + 1, total }));
  document.getElementById('qUnitBadge').textContent = item.q.unit;
  document.getElementById('qCatBadge').textContent = item.q.category;
  document.getElementById('qStem').textContent = `${state.session.idx + 1}. ${item.q.stem}`;

  const qst = getQStat(item.q.id);
  const isFlagged = qst.flagged;
  const btnFlag = document.getElementById('btnFlagQ');
  btnFlag.textContent = isFlagged ? `★ ${t('quiz.flagged')}` : `☆ ${t('quiz.flag')}`;
  btnFlag.setAttribute('aria-pressed', String(isFlagged));
  btnFlag.classList.toggle('btn-attention', isFlagged);
  const btnRep = document.getElementById('btnReportQ');
  btnRep.textContent = t(qst.reported ? 'quiz.reported' : 'quiz.report');
  btnRep.classList.toggle('btn-attention', !!qst.reported);

  const locked = state.session.mode === 'study' && item.locked;
  render(
    'qOptions',
    item.options.map((opt, oIdx) => {
      let cls = 'option-btn';
      if (locked) cls += opt.isCorrect ? ' correct' : item.selectedIdx === oIdx ? ' wrong' : '';
      else if (item.selectedIdx === oIdx) cls += ' selected';
      return h(
        'button',
        { type: 'button', class: cls, disabled: locked, dataset: { action: 'select-option', index: oIdx } },
        h('span', { class: 'opt-letter', 'aria-hidden': 'true' }, LETTERS[oIdx]),
        h('span', { class: 'sr-only' }, `${t('quiz.option', { letter: LETTERS[oIdx] })}: `),
        h('span', {}, opt.text),
        locked && opt.isCorrect && h('span', { class: 'sr-only' }, ` (${t('quiz.srCorrect')})`),
        locked &&
          !opt.isCorrect &&
          item.selectedIdx === oIdx &&
          h('span', { class: 'sr-only' }, ` (${t('quiz.srWrong')})`),
        !locked && item.selectedIdx === oIdx && h('span', { class: 'sr-only' }, ` (${t('quiz.srSelected')})`)
      );
    })
  );

  // Feedback box (study mode only)
  const fb = document.getElementById('qFeedback');
  const fbTitle = document.getElementById('qFeedbackTitle');
  const fbBody = document.getElementById('qFeedbackBody');
  const fbExp = document.getElementById('qFeedbackExp');

  if (state.session.mode === 'study' && item.locked) {
    const chosen = item.options[item.selectedIdx];
    const corrIdx = item.options.findIndex(o => o.isCorrect);
    fb.className = 'feedback-box show ' + (chosen.isCorrect ? 'ok' : 'err');
    fbTitle.textContent = chosen.isCorrect ? `✓ ${t('quiz.correctTitle')}` : `✗ ${t('quiz.wrongTitle')}`;
    if (focus === 'option') {
      announce(
        chosen.isCorrect
          ? t('quiz.announceCorrect')
          : t('quiz.announceWrong', { letter: LETTERS[corrIdx], text: item.options[corrIdx].text })
      );
    }
    render(
      fbBody,
      chosen.isCorrect
        ? t('quiz.wellDone')
        : [`${t('quiz.correctIs')} `, h('strong', {}, `${LETTERS[corrIdx]}) ${item.options[corrIdx].text}`)]
    );
    if (item.q.explanation) {
      render(fbExp, h('strong', {}, `${item.q.reference || t('quiz.explanation')}:`), ` ${item.q.explanation}`);
      fbExp.hidden = false;
    } else {
      fbExp.hidden = true;
    }
  } else {
    fb.className = 'feedback-box';
  }

  document.getElementById('btnPrevQ').disabled = state.session.idx === 0;
  const isLast = state.session.idx === total - 1;
  $('btnNextQ').hidden = isLast;
  $('btnFinishQuiz').hidden = !isLast;

  renderQuizMap();

  if (focus === 'stem') $('qStem').focus({ preventScroll: true });
  if (focus === 'option' && item.selectedIdx !== null) {
    // In study mode the options get locked, so focus moves to "Next" (or "Finish")
    const target = locked
      ? isLast
        ? $('btnFinishQuiz')
        : $('btnNextQ')
      : document.querySelector(`#qOptions [data-index="${item.selectedIdx}"]`);
    target?.focus({ preventScroll: true });
  }
}

export function selectOption(oIdx) {
  const item = state.session.items[state.session.idx];
  if (state.session.mode === 'study' && item.locked) return;

  item.selectedIdx = oIdx;
  if (state.session.mode === 'study') {
    item.locked = true;
    const isOk = item.options[oIdx].isCorrect;
    recordAnswer(item.q.id, isOk);
  }
  renderQuizQuestion({ focus: 'option' });
}

export function toggleFlagCurrent() {
  if (!state.session) return;
  const flagged = toggleFlagById(state.session.items[state.session.idx].q.id);
  renderQuizQuestion({ focus: 'none' });
  announce(t(flagged ? 'quiz.announceFlagged' : 'quiz.announceUnflagged'));
}

// Reports of questions that look wrong: stored with the progress so they can be
// copied and sent to whoever maintains the bank.
export async function reportQuestion(qid) {
  const st = getQStat(qid);
  if (st.reported) {
    const remove = await confirmDialog({
      title: t('report.removeTitle'),
      message: t('report.removeMessage', { note: st.reported }),
      okText: t('report.removeOk')
    });
    if (!remove) return false;
    delete st.reported;
  } else {
    const note = await promptDialog({
      title: t('report.title'),
      label: t('report.label'),
      placeholder: t('report.placeholder'),
      okText: t('report.save')
    });
    if (note === null) return false;
    st.reported = note.trim() || t('report.default');
  }
  state.progress[qid] = st;
  saveProgress();
  toast(t(st.reported ? 'report.saved' : 'report.removed'), { type: 'success' });
  return true;
}
export async function reportCurrent() {
  if (!state.session) return;
  if (await reportQuestion(state.session.items[state.session.idx].q.id)) renderQuizQuestion({ focus: 'none' });
}
export function copyReports() {
  const lines = [];
  state.subjects.forEach(s =>
    s.questions.forEach(q => {
      const st = getQStat(q.id);
      if (st.reported)
        lines.push(`[${q.id}] ${s.name} · ${q.unit} · ${q.category}\n${q.stem}\n${t('report.note')}: ${st.reported}`);
    })
  );
  if (!lines.length) {
    toast(t('report.none'));
    return;
  }
  const text = `${t('report.header')}\n\n` + lines.join('\n\n');
  const manualCopy = () =>
    showTextDialog({
      title: t('report.copyTitle'),
      message: t('report.copyManual'),
      text
    });
  if (!navigator.clipboard?.writeText) {
    manualCopy();
    return;
  }
  navigator.clipboard
    .writeText(text)
    .then(() => toast(t('report.copied', { count: lines.length }), { type: 'success' }))
    .catch(manualCopy);
}

export function prevQuestion() {
  if (state.session && state.session.idx > 0) {
    state.session.idx--;
    renderQuizQuestion();
  }
}
export function goToQuestion(i) {
  if (!state.session || i < 0 || i >= state.session.items.length) return;
  state.session.idx = i;
  renderQuizQuestion();
}

export function nextQuestion() {
  if (state.session && state.session.idx < state.session.items.length - 1) {
    state.session.idx++;
    renderQuizQuestion();
  }
}

export function renderQuizMap() {
  let answered = 0;
  render(
    'qMapGrid',
    state.session.items.map((it, i) => {
      if (it.selectedIdx !== null) answered++;
      let cls = 'q-dot';
      if (i === state.session.idx) cls += ' current';
      if (getQStat(it.q.id).flagged) cls += ' flagged';
      if (state.session.mode === 'study' && it.locked) cls += it.options[it.selectedIdx].isCorrect ? ' ok' : ' err';
      else if (it.selectedIdx !== null) cls += ' answered';
      const status =
        state.session.mode === 'study' && it.locked
          ? it.options[it.selectedIdx].isCorrect
            ? t('map.correct')
            : t('map.wrong')
          : it.selectedIdx !== null
            ? t('map.answered')
            : t('map.unanswered');
      const flaggedTxt = getQStat(it.q.id).flagged ? `, ${t('map.flagged')}` : '';
      return h(
        'button',
        {
          type: 'button',
          class: cls,
          dataset: { action: 'go-to-question', index: i },
          'aria-label': `${t('map.question', { n: i + 1 })}: ${status}${flaggedTxt}`,
          'aria-current': i === state.session.idx ? 'step' : null
        },
        i + 1
      );
    })
  );
  document.getElementById('mapAnsweredInfo').textContent = `${answered}/${state.session.items.length}`;
}

export async function confirmExitQuiz() {
  const ok = await confirmDialog({
    title: t('exit.title'),
    message: t(state.session?.mode === 'study' ? 'exit.studyMessage' : 'exit.examMessage'),
    okText: t('quiz.exit'),
    cancelText: t('exit.cancel')
  });
  if (ok) goHome();
}
