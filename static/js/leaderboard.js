/* ============================================================
   ECONQUEST v4 — Leaderboard
   ============================================================ */

import { showScreen } from './screen-manager.js';

let lbTab = 'today';
let lbPeriod = 'week';

export function initLeaderboard() {
  const tabs = document.getElementById('lbTabs');
  if (tabs) {
    tabs.addEventListener('click', (e) => {
      if (e.target.classList.contains('lb-tab')) {
        lbTab = e.target.dataset.tab;
        document.querySelectorAll('.lb-tab').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        fetchLeaderboard();
      }
    });
  }

  const periods = document.getElementById('lbPeriod');
  if (periods) {
    periods.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') {
        lbPeriod = e.target.dataset.period;
        periods.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        fetchLeaderboard();
      }
    });
  }

  document.getElementById('lb-back')?.addEventListener('click', () => showScreen('landing'));

  const lbScreen = document.getElementById('leaderboard');
  if (lbScreen) {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(m => {
        if (m.attributeName === 'class' && lbScreen.classList.contains('active')) fetchLeaderboard();
      });
    });
    observer.observe(lbScreen, {attributes: true});
  }

  fetchLeaderboard();
}

async function fetchLeaderboard() {
  const list = document.getElementById('lb-list');
  if (!list) return;
  list.innerHTML = '<div class="lb-empty">Načítání...</div>';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    let res;
    try {
      res = await fetch(`/api/leaderboard?period=${lbPeriod}`, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderLeaderboard(data.leaderboard || []);
  } catch (err) {
    list.innerHTML = '<div class="lb-empty">Žebříček není dostupný (server offline).</div>';
  }
}

function renderLeaderboard(players) {
  const list = document.getElementById('lb-list');
  if (!list) return;
  if (!players.length) {
    list.innerHTML = '<div class="lb-empty">Zatím žádná data.</div>';
    return;
  }
  list.innerHTML = players.map((p, i) => `
    <div class="lb-row">
      <div class="lb-rank">${i + 1}</div>
      <div class="lb-info">
        <div class="name">${p.nickname || p.name || 'Neznámý'}</div>
        <div class="detail">${p.school || ''} • ${p.turns_played || 1} tahů • streak ${p.max_streak ?? 0}</div>
      </div>
      <div class="lb-score">${p.final_score ?? p.score ?? 0}🪙</div>
    </div>
  `).join('');
}
