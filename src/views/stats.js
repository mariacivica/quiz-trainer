// ==========================================
// VIEW 6: STATS
// ==========================================
import { escapeHtml } from '../core/utils.js';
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
    return `<div class="stat-row">
      <div><div class="s-name">${escapeHtml(name)}</div>
        <div class="s-sub">${g.seen}/${g.total} vistas · ${g.mastered} dominadas · ${g.failed} falladas</div></div>
      <div class="mini-bar"><div style="width:${acc === null ? 0 : acc}%; background:${statColor(acc)};"></div></div>
      <div class="s-pct" style="color:${statColor(acc)}">${acc === null ? '—' : acc + '%'}</div>
    </div>`;
  }).join('');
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
  Object.keys(byUnit).sort().forEach(k => sortedUnits[k] = byUnit[k]);
  document.getElementById('statsUnits').innerHTML = statBlock(sortedUnits);
  document.getElementById('statsCats').innerHTML = statBlock(byCat);

  const weak = subj.questions
    .map(q => ({ q, st: getQStat(q.id) }))
    .filter(x => x.st.err > 0)
    .sort((a, b) => (b.st.err - b.st.ok) - (a.st.err - a.st.ok) || b.st.err - a.st.err)
    .slice(0, 10);
  document.getElementById('statsWeak').innerHTML = weak.length
    ? weak.map(({ q, st }) => `<div class="weak-item">
        <div class="pill-row" style="margin-bottom:4px;">
          <span class="badge badge-accent">${escapeHtml(q.unit)}</span><span class="badge">${escapeHtml(q.category)}</span>
          <span class="badge badge-danger">✗ ${st.err}</span><span class="badge badge-success">✓ ${st.ok}</span>
        </div>
        <div>${escapeHtml(q.stem)}</div>
        <div style="margin-top:4px; color:var(--success); font-weight:600;">✓ ${escapeHtml(q.options[q.correct])}</div>
      </div>`).join('')
    : '<div style="color:var(--text-muted); font-size:0.88rem;">Todavía no has fallado ninguna pregunta de esta asignatura. ¡Haz algún test para ver aquí tus puntos débiles!</div>';
  showView('view-stats');
}
export function startSmartFromStats() {
  openConfig(state.currentSubjectId);
  setCfgMode('study');
  setCfgFilter('smart');
}
