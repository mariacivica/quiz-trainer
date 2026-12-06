// ==========================================
// VIEW 1: HOME
// ==========================================
import { SUBJECT_STYLES } from '../config.js';
import { shortUnit, unitsOf } from '../core/bank.js';
import { $, h, render, trustedSvg } from '../dom.js';
import { countDue, getQStat } from '../progress-store.js';
import { state } from '../state.js';

export function renderHome() {
  let totalQ = 0,
    masteredQ = 0,
    totalHits = 0,
    totalTries = 0,
    totalDue = 0;

  const grid = $('subjectsGrid');
  grid.replaceChildren();

  state.subjects.forEach((subj, idx) => {
    const stStyle = SUBJECT_STYLES[idx % SUBJECT_STYLES.length];
    const qs = subj.questions;
    let sMastered = 0,
      sFailed = 0,
      sHits = 0,
      sTries = 0;
    const uCounts = {};

    qs.forEach(q => {
      uCounts[q.unit] = (uCounts[q.unit] || 0) + 1;
      const st = getQStat(q.id);
      if (st.last === 'ok') sMastered++;
      if (st.last === 'err') sFailed++;
      sHits += st.ok;
      sTries += st.ok + st.err;
    });

    const sDue = countDue(qs);
    totalDue += sDue;
    totalQ += qs.length;
    masteredQ += sMastered;
    totalHits += sHits;
    totalTries += sTries;

    const pct = qs.length ? Math.round((sMastered / qs.length) * 100) : 0;
    const acc = sTries ? Math.round((sHits / sTries) * 100) : null;

    const action = (name, label, cls) =>
      h('button', { type: 'button', class: `btn ${cls}`, dataset: { action: name, subject: subj.id } }, label);

    const card = h(
      'article',
      { class: 'card subj-card', 'aria-label': subj.name },
      h(
        'div',
        {},
        h(
          'div',
          { class: 'subj-header' },
          h('div', { class: 'subj-icon', 'aria-hidden': 'true' }, trustedSvg(stStyle.icon)),
          h(
            'div',
            {},
            h('h3', { class: 'subj-title' }, subj.name),
            h('div', { class: 'subj-meta' }, `${qs.length} preguntas · ${unitsOf(subj).length} unidades`)
          )
        ),
        h(
          'div',
          { class: 'pill-row mt-14' },
          unitsOf(subj).map(u => h('span', { class: 'badge' }, `${shortUnit(u)}: ${uCounts[u]}`)),
          sFailed > 0 && h('span', { class: 'badge badge-danger' }, `✗ ${sFailed} falladas`),
          sDue > 0 && h('span', { class: 'badge badge-warning' }, `${sDue} para repasar`),
          acc !== null && h('span', { class: 'badge badge-success' }, `${acc}% acierto`)
        ),
        h(
          'div',
          { class: 'progress-wrap mt-14' },
          h(
            'div',
            { class: 'progress-top' },
            h('span', {}, `Dominio: ${sMastered} / ${qs.length}`),
            h('span', {}, `${pct}%`)
          ),
          h(
            'div',
            {
              class: 'progress-bar',
              role: 'progressbar',
              'aria-label': `Dominio de ${subj.name}`,
              'aria-valuemin': 0,
              'aria-valuemax': 100,
              'aria-valuenow': pct
            },
            h('div', { class: 'progress-fill', style: `width:${pct}%;` })
          )
        )
      ),
      h(
        'div',
        { class: 'subj-actions' },
        action('open-config', 'Practicar', 'btn-primary'),
        action('open-bank', 'Banco', 'btn-secondary'),
        action('open-stats', 'Estadísticas', 'btn-secondary')
      )
    );
    card.style.setProperty('--accent', stStyle.accent);
    card.style.setProperty('--accent-soft', stStyle.soft);
    grid.appendChild(card);
  });

  const gPct = totalQ ? Math.round((masteredQ / totalQ) * 100) : 0;
  const gAcc = totalTries ? Math.round((totalHits / totalTries) * 100) + '%' : '—';

  const stat = (val, lbl) =>
    h('div', { class: 'hero-stat' }, h('div', { class: 'val' }, val), h('div', { class: 'lbl' }, lbl));
  render(
    'globalStats',
    stat(totalQ, 'Preguntas únicas'),
    stat(`${masteredQ} (${gPct}%)`, 'Dominadas'),
    stat(gAcc, 'Precisión global'),
    stat(totalDue, 'Para repasar hoy')
  );
}
