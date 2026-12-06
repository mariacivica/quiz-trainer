// Keyboard shortcuts during quiz
import { state } from './state.js';
import { nextQuestion, prevQuestion, selectOption, toggleFlagCurrent } from './views/quiz.js';

document.addEventListener('keydown', e => {
  if (!document.getElementById('view-quiz').classList.contains('active') || !state.session) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  // Enter sobre un botón ya lo activa el navegador: no lo usamos también como atajo
  if (e.key === 'Enter' && (tag === 'BUTTON' || tag === 'A')) return;

  const key = e.key.toLowerCase();
  const item = state.session.items[state.session.idx];
  const maxO = item.options.length;

  if (['1', '2', '3', '4', '5'].includes(key)) {
    const oi = parseInt(key) - 1;
    if (oi < maxO) selectOption(oi);
  } else if (['a', 'b', 'c', 'd', 'e'].includes(key)) {
    const oi = key.charCodeAt(0) - 97;
    if (oi < maxO) selectOption(oi);
  } else if (key === 'arrowright' || key === 'enter') {
    if (state.session.idx < state.session.items.length - 1) nextQuestion();
  } else if (key === 'arrowleft') {
    prevQuestion();
  } else if (key === 'f') {
    toggleFlagCurrent();
  }
});

// Aviso si se cierra la pestaña con un test a medias
window.addEventListener('beforeunload', e => {
  if (state.session && document.getElementById('view-quiz').classList.contains('active')) {
    e.preventDefault();
    e.returnValue = '';
  }
});
