// ==========================================
// VIEW 1: HOME
// ==========================================
import { SUBJECT_STYLES } from '../config.js';
import { shortUnit, unitsOf } from '../core/bank.js';
import { escapeHtml } from '../core/utils.js';
import { countDue, getQStat } from '../progress-store.js';
import { state } from '../state.js';
import { openBank } from './bank.js';
import { openConfig } from './setup.js';
import { openStats } from './stats.js';

export function renderHome() {
  let totalQ = 0, masteredQ = 0, failedQ = 0, totalHits = 0, totalTries = 0, totalDue = 0;

  const grid = document.getElementById('subjectsGrid');
  grid.innerHTML = '';

  state.subjects.forEach((subj, idx) => {
    const stStyle = SUBJECT_STYLES[idx % SUBJECT_STYLES.length];
    const qs = subj.questions;
    let sMastered = 0, sFailed = 0, sHits = 0, sTries = 0;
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
    failedQ += sFailed;
    totalHits += sHits;
    totalTries += sTries;

    const pct = qs.length ? Math.round((sMastered / qs.length) * 100) : 0;
    const acc = sTries ? Math.round((sHits / sTries) * 100) : null;

    const card = document.createElement('div');
    card.className = 'card subj-card';
    card.style.setProperty('--accent', stStyle.accent);
    card.style.setProperty('--accent-soft', stStyle.soft);
    card.innerHTML = `
      <div>
        <div class="subj-header">
          <div class="subj-icon">${stStyle.icon}</div>
          <div>
            <div class="subj-title">${escapeHtml(subj.name)}</div>
            <div class="subj-meta">${qs.length} preguntas · ${unitsOf(subj).length} unidades</div>
          </div>
        </div>

        <div class="pill-row" style="margin-top:14px;">
          ${unitsOf(subj).map(u => `<span class="badge">${escapeHtml(shortUnit(u))}: ${uCounts[u]}</span>`).join('')}
          ${sFailed > 0 ? `<span class="badge badge-danger">✗ ${sFailed} falladas</span>` : ''}
          ${sDue > 0 ? `<span class="badge badge-warning">${sDue} para repasar</span>` : ''}
          ${acc !== null ? `<span class="badge badge-success">${acc}% acierto</span>` : ''}
        </div>

        <div class="progress-wrap" style="margin-top:14px;">
          <div class="progress-top">
            <span>Dominio: ${sMastered} / ${qs.length}</span>
            <span>${pct}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${pct}%;"></div>
          </div>
        </div>
      </div>

      <div class="subj-actions">
        <button class="btn btn-primary" onclick="openConfig('${subj.id}')">Practicar</button>
        <button class="btn btn-secondary" onclick="openBank('${subj.id}')">Banco</button>
        <button class="btn btn-secondary" onclick="openStats('${subj.id}')">Estadísticas</button>
      </div>
    `;
    grid.appendChild(card);
  });

  const gPct = totalQ ? Math.round((masteredQ / totalQ) * 100) : 0;
  const gAcc = totalTries ? Math.round((totalHits / totalTries) * 100) + '%' : '—';

  document.getElementById('globalStats').innerHTML = `
    <div class="hero-stat"><div class="val">${totalQ}</div><div class="lbl">Preguntas Únicas</div></div>
    <div class="hero-stat"><div class="val">${masteredQ} (${gPct}%)</div><div class="lbl">Dominadas</div></div>
    <div class="hero-stat"><div class="val">${gAcc}</div><div class="lbl">Precisión Global</div></div>
    <div class="hero-stat"><div class="val">${totalDue}</div><div class="lbl">Para repasar hoy</div></div>
  `;
}
