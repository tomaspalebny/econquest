/* ============================================================
   ECONQUEST v5 — Leaderboard (server nebo lokální)
   ============================================================ */

import { goBack } from './screen-manager.js';
import { fetchLeaderboard } from './api-client.js';
import { escapeHtml } from './util.js';

let lbMode = '';
let lbPeriod = 'week';

const SCHOOLS = { gymnazium: 'Gymnázium', stredni: 'Střední škola', econ_muni: 'ECON MUNI', vysoka: 'Jiná VŠ', jine: 'Veřejnost' };

export function initLeaderboard() {
  document.getElementById('lbTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.lb-tab');
    if (!btn) return;
    lbMode = btn.dataset.mode || '';
    document.querySelectorAll('.lb-tab').forEach(b => b.classList.toggle('active', b === btn));
    refreshLeaderboard();
  });

  document.getElementById('lbPeriod')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    lbPeriod = btn.dataset.period;
    document.querySelectorAll('#lbPeriod button').forEach(b => b.classList.toggle('active', b === btn));
    refreshLeaderboard();
  });

  document.getElementById('lb-back')?.addEventListener('click', () => goBack('landing'));

  const lbScreen = document.getElementById('leaderboard');
  if (lbScreen) {
    new MutationObserver(() => {
      if (lbScreen.classList.contains('active')) refreshLeaderboard();
    }).observe(lbScreen, { attributes: true, attributeFilter: ['class'] });
  }
}

export async function refreshLeaderboard() {
  const list = document.getElementById('lb-list');
  const note = document.getElementById('lb-source');
  if (!list) return;
  list.innerHTML = '<div class="lb-empty">Načítání…</div>';
  const { rows, source } = await fetchLeaderboard(lbPeriod, 50, lbMode);
  if (note) {
    note.textContent = source === 'local'
      ? 'Offline režim: žebříček je uložený jen v tomto zařízení.'
      : 'Online žebříček (jen ověřené hry).';
  }
  if (!rows.length) {
    list.innerHTML = '<div class="lb-empty">Zatím žádná data. Buď první.</div>';
    return;
  }
  list.innerHTML = rows.map((p, i) => `
    <div class="lb-row">
      <div class="lb-rank">${i + 1}</div>
      <div class="lb-info">
        <div class="name">${escapeHtml(p.nickname || p.name || 'Neznámý')}</div>
        <div class="detail">${escapeHtml(SCHOOLS[p.school] || p.school || '')} • ${Number(p.turns_played) || 1} tahů • série ${Number(p.max_streak) || 0}</div>
      </div>
      <div class="lb-score">${Number(p.final_score ?? p.score ?? 0)} 🪙</div>
    </div>`).join('');
}
