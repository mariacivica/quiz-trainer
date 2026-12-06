// ==========================================
// VIEW 3: QUIZ RUNNER
// ==========================================
import { LETTERS } from '../config.js';
import { reviewPriority } from '../core/scheduler.js';
import { escapeHtml, fmtTime, shuffle } from '../core/utils.js';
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
    pool = shuffle(pool).sort((a, b) => prio(b) - prio(a)).slice(0, state.cfg.count);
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
  renderQuizQuestion();
  showView('view-quiz');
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
  if (state.timerInterval) { clearInterval(state.timerInterval); state.timerInterval = null; }
}

export function renderQuizQuestion() {
  const item = state.session.items[state.session.idx];
  const total = state.session.items.length;

  document.getElementById('quizProgressLabel').textContent = `${state.session.idx + 1} / ${total}`;
  document.getElementById('quizProgressBar').style.width = `${((state.session.idx + 1) / total) * 100}%`;
  document.getElementById('qUnitBadge').textContent = item.q.unit;
  document.getElementById('qCatBadge').textContent = item.q.category;
  document.getElementById('qStem').textContent = `${state.session.idx + 1}. ${item.q.stem}`;

  const qst = getQStat(item.q.id);
  const isFlagged = qst.flagged;
  const btnFlag = document.getElementById('btnFlagQ');
  btnFlag.textContent = isFlagged ? '★ Marcada' : '☆ Marcar duda';
  btnFlag.style.borderColor = isFlagged ? 'var(--warning)' : '';
  const btnRep = document.getElementById('btnReportQ');
  btnRep.textContent = qst.reported ? 'Aviso guardado' : 'Avisar de error';
  btnRep.style.borderColor = qst.reported ? 'var(--warning)' : '';

  const optsWrap = document.getElementById('qOptions');
  optsWrap.innerHTML = '';

  item.options.forEach((opt, oIdx) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    if (state.session.mode === 'study' && item.locked) {
      btn.disabled = true;
      if (opt.isCorrect) btn.classList.add('correct');
      else if (item.selectedIdx === oIdx) btn.classList.add('wrong');
    } else if (item.selectedIdx === oIdx) {
      btn.classList.add('selected');
    }

    btn.innerHTML = `<span class="opt-letter">${LETTERS[oIdx]}</span><span>${escapeHtml(opt.text)}</span>`;
    btn.onclick = () => selectOption(oIdx);
    optsWrap.appendChild(btn);
  });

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
    fbBody.innerHTML = chosen.isCorrect
      ? 'Bien hecho, pregunta dominada.'
      : `La opción correcta es <strong>${LETTERS[corrIdx]}) ${escapeHtml(item.options[corrIdx].text)}</strong>`;
    if (item.q.explanation) {
      const refStr = item.q.reference ? `<strong>${escapeHtml(item.q.reference)}:</strong> ` : '<strong>Justificación:</strong> ';
      fbExp.innerHTML = refStr + escapeHtml(item.q.explanation);
      fbExp.style.display = 'block';
    } else {
      fbExp.style.display = 'none';
    }
  } else {
    fb.className = 'feedback-box';
  }

  document.getElementById('btnPrevQ').disabled = state.session.idx === 0;
  const isLast = state.session.idx === total - 1;
  document.getElementById('btnNextQ').style.display = isLast ? 'none' : 'inline-flex';
  document.getElementById('btnFinishQuiz').style.display = isLast ? 'inline-flex' : 'none';

  renderQuizMap();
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
  renderQuizQuestion();
}

export function toggleFlagCurrent() {
  if (!state.session) return;
  toggleFlagById(state.session.items[state.session.idx].q.id);
  renderQuizQuestion();
}

// Avisos de preguntas con posibles errores: se guardan con el progreso
// y se pueden copiar para enviárselos a quien mantenga el banco.
export function reportQuestion(qid) {
  const st = getQStat(qid);
  if (st.reported) {
    if (!confirm('Esta pregunta ya tiene un aviso:\n\n"' + st.reported + '"\n\n¿Quieres quitar el aviso?')) return false;
    delete st.reported;
  } else {
    const note = prompt('¿Qué crees que está mal en esta pregunta? (opción correcta dudosa, texto cortado, errata…)', '');
    if (note === null) return false;
    st.reported = note.trim() || 'Posible error';
  }
  state.progress[qid] = st;
  saveProgress();
  return true;
}
export function reportCurrent() {
  if (!state.session) return;
  if (reportQuestion(state.session.items[state.session.idx].q.id)) renderQuizQuestion();
}
export function copyReports() {
  const lines = [];
  state.subjects.forEach(s => s.questions.forEach(q => {
    const st = getQStat(q.id);
    if (st.reported) lines.push(`[${q.id}] ${s.name} · ${q.unit} · ${q.category}\n${q.stem}\nAviso: ${st.reported}`);
  }));
  if (!lines.length) { alert('No hay avisos de error guardados.'); return; }
  const text = 'Avisos de preguntas del simulador\n\n' + lines.join('\n\n');
  const done = () => alert(`✓ Copiados ${lines.length} aviso(s). Pégalos en un mensaje para enviarlos.`);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => prompt('Copia este texto:', text));
  } else {
    prompt('Copia este texto:', text);
  }
}

export function prevQuestion() {
  if (state.session && state.session.idx > 0) {
    state.session.idx--;
    renderQuizQuestion();
  }
}
export function nextQuestion() {
  if (state.session && state.session.idx < state.session.items.length - 1) {
    state.session.idx++;
    renderQuizQuestion();
  }
}

export function renderQuizMap() {
  const grid = document.getElementById('qMapGrid');
  grid.innerHTML = '';
  let answered = 0;
  state.session.items.forEach((it, i) => {
    if (it.selectedIdx !== null) answered++;
    const dot = document.createElement('button');
    dot.className = 'q-dot';
    if (i === state.session.idx) dot.classList.add('current');
    if (getQStat(it.q.id).flagged) dot.classList.add('flagged');

    if (state.session.mode === 'study' && it.locked) {
      dot.classList.add(it.options[it.selectedIdx].isCorrect ? 'ok' : 'err');
    } else if (it.selectedIdx !== null) {
      dot.classList.add('answered');
    }
    dot.textContent = i + 1;
    dot.onclick = () => { state.session.idx = i; renderQuizQuestion(); };
    grid.appendChild(dot);
  });
  document.getElementById('mapAnsweredInfo').textContent = `${answered}/${state.session.items.length}`;
}

export function confirmExitQuiz() {
  if (confirm('¿Seguro que quieres salir del test actual?')) {
    goHome();
  }
}
