// Statistics view: accuracy by unit and type, plus the questions you miss most
import { h, render } from '../dom.js';
import { t } from '../i18n/index.js';
import { getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { getSubject, showView } from './nav.js';
import { openConfig, setCfgFilter, setCfgMode } from './setup.js';

/** Accuracy level used to colour a row: good (≥70%), mid (≥50%), low, or none (no data). */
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
        h(
          'div',
          { class: 's-sub' },
          t('stats.rowSummary', { seen: g.seen, total: g.total, mastered: g.mastered, failed: g.failed })
        )
      ),
      h(
        'div',
        {
          class: 'mini-bar',
          role: 'img',
          'aria-label': acc === null ? t('stats.noData') : t('stats.accuracy', { pct: acc })
        },
        h('div', { class: 'mini-bar-fill', style: `width:${acc ?? 0}%` })
      ),
      h('div', { class: 's-pct' }, acc === null ? '—' : acc + '%')
    );
  });
}
export function openStats(subjId) {
  state.currentSubjectId = subjId;
  renderStats();
  showView('view-stats');
}

/** Renders the statistics of the current subject (also used when the language changes). */
export function renderStats() {
  const subj = getSubject(state.currentSubjectId);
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
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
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
      : h('div', { class: 'empty-note' }, t('stats.noMistakes'))
  );
}
export function startSmartFromStats() {
  openConfig(state.currentSubjectId);
  setCfgMode('study');
  setCfgFilter('smart');
}
