/* ============================================================
   ECONQUEST v4 — Registration
   ============================================================ */

import { AVATARS, PLAYER_COLORS } from './game-data.js';
import { registerPlayer, startGameSession } from './api-client.js';
import { showScreen } from './screen-manager.js';
import { buildBoard } from './board-renderer.js';
import { startGame } from './game-engine.js';

export let selectedPlayerCount = 2;
let registrations = [];

function updatePlayerCountUI() {
  document.querySelectorAll('.player-count button').forEach((btn, idx) => {
    btn.classList.toggle('selected', idx + 1 === selectedPlayerCount);
  });
  renderPlayerForms();
}

export function initRegistration() {
  const pc = document.querySelector('.player-count');
  if (!pc) return;
  pc.addEventListener('click', (e) => {
    if (e.target.tagName !== 'BUTTON') return;
    selectedPlayerCount = parseInt(e.target.dataset.count, 10);
    updatePlayerCountUI();
  });

  document.getElementById('registration-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await handleStartGame();
  });

  renderPlayerForms();
}

function renderPlayerForms() {
  const container = document.getElementById('player-forms');
  if (!container) return;
  registrations = [];
  let html = '';
  for (let i = 0; i < selectedPlayerCount; i++) {
    const avatarHtml = AVATARS.map((a, idx) =>
      `<button type="button" data-player="${i}" data-avatar="${idx}" class="avatar-btn${idx === i ? ' selected' : ''}" title="${a}">${a}</button>`
    ).join('');
    html += `
      <div class="player-form" data-player="${i}">
        <h3>🎓 Hráč ${i + 1}</h3>
        <div class="form-row">
          <input type="text" id="player-name-${i}" placeholder="Jméno" required>
          <select id="player-school-${i}" required>
            <option value="">Škola</option>
            <option value="gymnazium">Gymnázium</option>
            <option value="stredni">Střední škola</option>
            <option value="vysoka">Vysoká škola</option>
            <option value="jine">Jiné</option>
          </select>
        </div>
        <div class="form-row">
          <div class="avatar-picker" id="avatar-picker-${i}">${avatarHtml}</div>
        </div>
      </div>`;
    registrations.push({avatar: i, name: '', school: ''});
  }
  container.innerHTML = html;

  container.querySelectorAll('.avatar-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = parseInt(btn.dataset.player, 10);
      container.querySelectorAll(`.avatar-btn[data-player="${p}"]`).forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      registrations[p].avatar = parseInt(btn.dataset.avatar, 10);
    });
  });
}

async function handleStartGame() {
  const players = [];
  for (let i = 0; i < selectedPlayerCount; i++) {
    const nameEl = document.getElementById(`player-name-${i}`);
    const schoolEl = document.getElementById(`player-school-${i}`);
    if (!nameEl || !schoolEl) continue;
    const name = nameEl.value.trim();
    const school = schoolEl.value;
    if (!name || !school) {
      alert(`Vyplň jméno a školu pro hráče ${i + 1}`);
      return;
    }
    players.push({
      id: i,
      name,
      school,
      avatar: registrations[i].avatar,
      color: PLAYER_COLORS[i % PLAYER_COLORS.length],
      coins: 10,
      tile: 0,
      finished: false,
      skipTurn: false,
      doubleNext: false,
      title: null,
      rank: null,
      visited: new Set([0]),
      apiId: null,
      gameId: null,
      sessionToken: null
    });
  }
  // API registration (best effort)
  for (const p of players) {
    const reg = await registerPlayer(p.name, p.school);
    if (reg && reg.player_id) {
      p.apiId = reg.player_id;
      const session = await startGameSession(p.apiId);
      if (session && session.game_id) {
        p.gameId = session.game_id;
        p.sessionToken = session.session_token;
      }
    }
  }
  buildBoard();
  showScreen('gameboard');
  await startGame(players);
}
