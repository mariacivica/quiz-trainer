// ==========================================
// VIEW 6: STATS
// ==========================================
import { h, render } from '../dom.js';
import { getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, showView } from './nav.js';
import { openConfig, setCfgFilter, setCfgMode } from './setup.js';

export function statColor(p) {
  if (p === null) return 'var(--border)';
  return p >= 70 ? 'var(--success)' : (p >= 50 ? 'var(--warning)' : 'var(--danger)');
}
export function statBlock(groups) {
  return Object.keys(groups).map(name => {
    const g = groups[name];
    const acc = g.tries ? Math.round((g.hits / g.tries) * 100) : null;
    return h('div', { class: 'stat-row' },
      h('div', {},
        h('div', { class: 's-name' }, name),
        h('div', { class: 's-sub' }, `${g.seen}/${g.total} vistas · ${g.mastered} dominadas · ${g.failed} falladas`)
      ),
      h('div', { class: 'mini-bar', role: 'img', 'aria-label': acc === null ? 'Sin datos' : `${acc}% de acierto` },
        h('div', { style: `width:${acc === null ? 0 : acc}%; background:${statColor(acc)};` })),
      h('div', { class: 's-pct', style: `color:${statColor(acc)}` }, acc === null ? '—' : acc + '%')
    );
  });
}
export function openStats(subjId) {
  state.currentSubjectId = subjId;
  const subj = getSubject(subjId);
  document.getElementById('statsSubjTitle').textContent = subj.name;
  const byUnit = {}, byCat = {};
  subj.questions.forEach(q => {
    const st = getQStat(q.id);
    [[byUnit, q.unit], [byCat, q.category]].forEach(([obj, key]) => {
      const g = obj[key] || (obj[key] = { total: 0, seen: 0, mastered: 0, failed: 0, hits: 0, tries: 0 });
      g.total++;
      if (st.last !== null) g.seen++;
      if (st.last === 'ok') g.mastered++;
      if (st.last === 'err') g.failed++;
      g.hits += st.ok; g.tries += st.ok + st.err;
    });
  });
  const sortedUnits = {};
  Object.keys(byUnit).sort((a, b) => a.localeCompare(b, 'es', { numeric: true })).forEach(k => sortedUnits[k] = byUnit[k]);
  render('statsUnits', statBlock(sortedUnits));
  render('statsCats', statBlock(byCat));

  const weak = subj.questions
    .map(q => ({ q, st: getQStat(q.id) }))
    .filter(x => x.st.err > 0)
    .sort((a, b) => (b.st.err - b.st.ok) - (a.st.err - a.st.ok) || b.st.err - a.st.err)
    .slice(0, 10);
  render('statsWeak', weak.length
    ? weak.map(({ q, st }) => h('div', { class: 'weak-item' },
        h('div', { class: 'pill-row', style: 'margin-bottom:4px;' },
          h('span', { class: 'badge badge-accent' }, q.unit),
          h('span', { class: 'badge' }, q.category),
          h('span', { class: 'badge badge-danger' }, `✗ ${st.err}`),
          h('span', { class: 'badge badge-success' }, `✓ ${st.ok}`)
        ),
        h('div', {}, q.stem),
        h('div', { style: 'margin-top:4px; color:var(--success); font-weight:600;' }, `✓ ${q.options[q.correct]}`)
      ))
    : h('div', { style: 'color:var(--text-muted); font-size:0.88rem;' },
        'Todavía no has fallado ninguna pregunta de esta asignatura. ¡Haz algún test para ver aquí tus puntos débiles!'));
  showView('view-stats');
}
export function startSmartFromStats() {
  openConfig(state.currentSubjectId);
  setCfgMode('study');
  setCfgFilter('smart');
}
