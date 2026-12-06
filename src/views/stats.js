// ==========================================
// VIEW 6: STATS
// ==========================================
import { h, render } from '../dom.js';
import { getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, showView } from './nav.js';
import { openConfig, setCfgFilter, setCfgMode } from './setup.js';

/** Nivel de acierto para colorear la fila: good (≥70 %), mid (≥50 %), low o none (sin datos). */
export function statLevel(p) {
  if (p === null) return 'none';
  return p >= 70 ? 'good' : p >= 50 ? 'mid' : 'low';
}
export function statBlock(groups) {
  return Object.keys(groups).map(name => {
    const g = groups[name];
    const acc = g.tries ? Math.round((g.hits / g.tries) * 100) : null;
    return h(
      'div',
      { class: 'stat-row', dataset: { level: statLevel(acc) } },
      h(
        'div',
        {},
        h('div', { class: 's-name' }, name),
        h('div', { class: 's-sub' }, `${g.seen}/${g.total} vistas · ${g.mastered} dominadas · ${g.failed} falladas`)
      ),
      h(
        'div',
        { class: 'mini-bar', role: 'img', 'aria-label': acc === null ? 'Sin datos' : `${acc}% de acierto` },
        h('div', { class: 'mini-bar-fill', style: `width:${acc ?? 0}%` })
      ),
      h('div', { class: 's-pct' }, acc === null ? '—' : acc + '%')
    );
  });
}
export function openStats(subjId) {
  state.currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('statsSubjTitle').textContent = subj.name;
  const byUnit = {},
    byCat = {};
  subj.questions.forEach(q => {
    const st = getQStat(q.id);
    [
      [byUnit, q.unit],
      [byCat, q.category]
    ].forEach(([obj, key]) => {
      const g = obj[key] || (obj[key] = { total: 0, seen: 0, mastered: 0, failed: 0, hits: 0, tries: 0 });
      g.total++;
      if (st.last !== null) g.seen++;
      if (st.last === 'ok') g.mastered++;
      if (st.last === 'err') g.failed++;
      g.hits += st.ok;
      g.tries += st.ok + st.err;
    });
  });
  const sortedUnits = {};
  Object.keys(byUnit)
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
    .forEach(k => (sortedUnits[k] = byUnit[k]));
  render('statsUnits', statBlock(sortedUnits));
  render('statsCats', statBlock(byCat));

  const weak = subj.questions
    .map(q => ({ q, st: getQStat(q.id) }))
    .filter(x => x.st.err > 0)
    .sort((a, b) => b.st.err - b.st.ok - (a.st.err - a.st.ok) || b.st.err - a.st.err)
    .slice(0, 10);
  render(
    'statsWeak',
    weak.length
      ? weak.map(({ q, st }) =>
          h(
            'div',
            { class: 'weak-item' },
            h(
              'div',
              { class: 'pill-row mb-4' },
              h('span', { class: 'badge badge-accent' }, q.unit),
              h('span', { class: 'badge' }, q.category),
              h('span', { class: 'badge badge-danger' }, `✗ ${st.err}`),
              h('span', { class: 'badge badge-success' }, `✓ ${st.ok}`)
            ),
            h('div', {}, q.stem),
            h('div', { class: 'correct-answer' }, `✓ ${q.options[q.correct]}`)
          )
        )
      : h(
          'div',
          { class: 'empty-note' },
          'Todavía no has fallado ninguna pregunta de esta asignatura. ¡Haz algún test para ver aquí tus puntos débiles!'
        )
  );
  showView('view-stats');
}
export function startSmartFromStats() {
  openConfig(state.currentSubjectId);
  setCfgMode('study');
  setCfgFilter('smart');
}
