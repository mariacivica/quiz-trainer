// ==========================================
// VIEW 3: QUIZ RUNNER
// ==========================================
import { LETTERS } from '../config.js';
import { reviewPriority } from '../core/scheduler.js';
import { fmtTime, shuffle } from '../core/utils.js';
import { $, announce, h, render } from '../dom.js';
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
    // Repaso inteligente: se cogen las de mayor prioridad (desempate aleatorio) y luego se barajan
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
      pill.textContent = `Quedan ${fmtTime(left)}`;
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

/** Pinta la pregunta actual. focus: 'stem' (al cambiar de pregunta), 'option' (tras responder) o 'none'. */
export function renderQuizQuestion({ focus = 'stem' } = {}) {
  const item = state.session.items[state.session.idx];
  const total = state.session.items.length;

  document.getElementById('quizProgressLabel').textContent = `${state.session.idx + 1} / ${total}`;
  const progressPct = Math.round(((state.session.idx + 1) / total) * 100);
  document.getElementById('quizProgressBar').style.width = `${progressPct}%`;
  const bar = $('quizProgress');
  bar.setAttribute('aria-valuenow', progressPct);
  bar.setAttribute('aria-valuetext', `Pregunta ${state.session.idx + 1} de ${total}`);
  document.getElementById('qUnitBadge').textContent = item.q.unit;
  document.getElementById('qCatBadge').textContent = item.q.category;
  document.getElementById('qStem').textContent = `${state.session.idx + 1}. ${item.q.stem}`;

  const qst = getQStat(item.q.id);
  const isFlagged = qst.flagged;
  const btnFlag = document.getElementById('btnFlagQ');
  btnFlag.textContent = isFlagged ? '★ Marcada' : '☆ Marcar duda';
  btnFlag.setAttribute('aria-pressed', String(isFlagged));
  btnFlag.classList.toggle('btn-attention', isFlagged);
  const btnRep = document.getElementById('btnReportQ');
  btnRep.textContent = qst.reported ? 'Aviso guardado' : 'Avisar de error';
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
        h('span', { class: 'sr-only' }, `Opción ${LETTERS[oIdx]}: `),
        h('span', {}, opt.text),
        locked && opt.isCorrect && h('span', { class: 'sr-only' }, ' (respuesta correcta)'),
        locked &&
          !opt.isCorrect &&
          item.selectedIdx === oIdx &&
          h('span', { class: 'sr-only' }, ' (tu respuesta, incorrecta)'),
        !locked && item.selectedIdx === oIdx && h('span', { class: 'sr-only' }, ' (seleccionada)')
      );
    })
  );

  // Feedback box (Study mode)
  const fb = document.getElementById('qFeedback');
  const fbTitle = document.getElementById('qFeedbackTitle');
  const fbBody = document.getElementById('qFeedbackBody');
  const fbExp = document.getElementById('qFeedbackExp');

  if (state.session.mode === 'study' && item.locked) {
    const chosen = item.options[item.selectedIdx];
    const corrIdx = item.options.findIndex(o => o.isCorrect);
    fb.className = 'feedback-box show ' + (chosen.isCorrect ? 'ok' : 'err');
    fbTitle.textContent = chosen.isCorrect ? '✓ ¡Respuesta correcta!' : '✗ Respuesta incorrecta';
    if (focus === 'option') {
      announce(
        chosen.isCorrect
          ? 'Respuesta correcta.'
          : `Respuesta incorrecta. La correcta es la ${LETTERS[corrIdx]}: ${item.options[corrIdx].text}`
      );
    }
    render(
      fbBody,
      chosen.isCorrect
        ? 'Bien hecho, pregunta dominada.'
        : ['La opción correcta es ', h('strong', {}, `${LETTERS[corrIdx]}) ${item.options[corrIdx].text}`)]
    );
    if (item.q.explanation) {
      render(fbExp, h('strong', {}, `${item.q.reference || 'Justificación'}:`), ` ${item.q.explanation}`);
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
    // En modo estudio las opciones quedan bloqueadas: el foco pasa a "Siguiente" (o "Finalizar")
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
  announce(flagged ? 'Pregunta marcada como duda.' : 'Marca de duda quitada.');
}

// Avisos de preguntas con posibles errores: se guardan con el progreso
// y se pueden copiar para enviárselos a quien mantenga el banco.
export async function reportQuestion(qid) {
  const st = getQStat(qid);
  if (st.reported) {
    const remove = await confirmDialog({
      title: '¿Quitar el aviso?',
      message: `Esta pregunta ya tiene un aviso:\n«${st.reported}»`,
      okText: 'Quitar aviso'
    });
    if (!remove) return false;
    delete st.reported;
  } else {
    const note = await promptDialog({
      title: 'Avisar de un error',
      label: '¿Qué crees que está mal en esta pregunta?',
      placeholder: 'Opción correcta dudosa, texto cortado, errata…',
      okText: 'Guardar aviso'
    });
    if (note === null) return false;
    st.reported = note.trim() || 'Posible error';
  }
  state.progress[qid] = st;
  saveProgress();
  toast(st.reported ? 'Aviso guardado. Puedes copiarlos todos desde el banco.' : 'Aviso quitado.', { type: 'success' });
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
      if (st.reported) lines.push(`[${q.id}] ${s.name} · ${q.unit} · ${q.category}\n${q.stem}\nAviso: ${st.reported}`);
    })
  );
  if (!lines.length) {
    toast('No hay avisos de error guardados.');
    return;
  }
  const text = 'Avisos de preguntas del simulador\n\n' + lines.join('\n\n');
  const manualCopy = () =>
    showTextDialog({
      title: 'Copia los avisos',
      message: 'No se ha podido copiar automáticamente. Selecciona el texto y cópialo.',
      text
    });
  if (!navigator.clipboard?.writeText) {
    manualCopy();
    return;
  }
  navigator.clipboard
    .writeText(text)
    .then(() =>
      toast(
        lines.length === 1
          ? 'Aviso copiado. Pégalo en un mensaje para enviarlo.'
          : `${lines.length} avisos copiados. Pégalos en un mensaje para enviarlos.`,
        { type: 'success' }
      )
    )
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
            ? 'acertada'
            : 'fallada'
          : it.selectedIdx !== null
            ? 'respondida'
            : 'sin responder';
      const flaggedTxt = getQStat(it.q.id).flagged ? ', marcada como duda' : '';
      return h(
        'button',
        {
          type: 'button',
          class: cls,
          dataset: { action: 'go-to-question', index: i },
          'aria-label': `Pregunta ${i + 1}: ${status}${flaggedTxt}`,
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
    title: '¿Salir del test?',
    message:
      state.session?.mode === 'study'
        ? 'Las respuestas que ya has dado se han guardado.'
        : 'Se perderán las respuestas de este test: solo se guardan al entregarlo.',
    okText: 'Salir',
    cancelText: 'Seguir con el test'
  });
  if (ok) goHome();
}
