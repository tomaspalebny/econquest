/* ============================================================
   ECONQUEST v4 — Registration
   ============================================================ */

import { AVATARS, PLAYER_COLORS, rules } from './game-data.js';
import { initLearning } from './learning.js';
import { registerPlayer, startGameSession } from './api-client.js';
import { showScreen } from './screen-manager.js';
import { buildBoard } from './board-renderer.js';
import { startGame, showQuickMessage } from './game-engine.js';

export let selectedPlayerCount = 1;
export let selectedMode = 'maturant';
let registrations = [];

function updatePlayerCountUI() {
  document.querySelectorAll('.player-count button').forEach((btn, idx) => {
    btn.classList.toggle('selected', idx + 1 === selectedPlayerCount);
  });
  renderPlayerForms();
}

export function initRegistration() {
  document.getElementById('reg-back')?.addEventListener('click', () => showScreen('landing'));

  const modeSelector = document.getElementById('mode-selector');
  if (modeSelector) {
    modeSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.mode-btn');
      if (!btn) return;
      selectedMode = btn.dataset.mode || 'maturant';
      modeSelector.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('selected', b === btn));
      renderPlayerForms();
    });
  }

  const pc = document.querySelector('.player-count');
  if (pc) {
    pc.addEventListener('click', (e) => {
      if (e.target.tagName !== 'BUTTON') return;
      selectedPlayerCount = parseInt(e.target.dataset.count, 10);
      updatePlayerCountUI();
    });
  }

  document.getElementById('registration-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await handleStartGame();
  });

  updatePlayerCountUI();
}

function renderPlayerForms() {
  const container = document.getElementById('player-forms');
  if (!container) return;
  registrations = [];
  const defaultSchool = (selectedMode === 'student' || selectedMode === 'employee') ? 'econ_muni' : '';
  let html = '';
  for (let i = 0; i < selectedPlayerCount; i++) {
    const avatarHtml = AVATARS.map((a, idx) =>
      `<button type="button" data-player="${i}" data-avatar="${idx}" class="avatar-btn${idx === i ? ' selected' : ''}" title="${a}">${a}</button>`
    ).join('');
    html += `
      <div class="player-form" data-player="${i}">
        <h3>🎓 Hráč ${i + 1}</h3>
        <div class="form-row">
          <input type="text" id="player-name-${i}" placeholder="Přezdívka nebo jméno" maxlength="24" required>
          <select id="player-school-${i}" required>
            <option value="">Odkud jsi?</option>
            <option value="gymnazium">Gymnázium</option>
            <option value="stredni">Střední škola / OA</option>
            <option value="econ_muni"${defaultSchool === 'econ_muni' ? ' selected' : ''}>ECON MUNI</option>
            <option value="vysoka">Jiná VŠ</option>
            <option value="jine">Veřejnost / Jiné</option>
          </select>
        </div>
        <div class="form-row">
          <div class="avatar-picker" id="avatar-picker-${i}">${avatarHtml}</div>
        </div>
      </div>`;
    registrations.push({ avatar: i, name: '', school: defaultSchool });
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
  const playBtn = document.getElementById('play-button');
  if (playBtn) {
    playBtn.disabled = true;
    playBtn.textContent = '⏳ Připravuji Brno...';
  }

  try {
    const players = [];
    for (let i = 0; i < selectedPlayerCount; i++) {
      const nameEl = document.getElementById(`player-name-${i}`);
      const schoolEl = document.getElementById(`player-school-${i}`);
      if (!nameEl || !schoolEl) continue;
      const name = nameEl.value.trim();
      const school = schoolEl.value;
      if (!/^[\p{L}\p{N}_ .,'!?+-]{1,24}$/u.test(name)) {
        showQuickMessage(`Přezdívka hráče ${i + 1}: jen písmena, čísla a běžná interpunkce`);
        return;
      }
      if (!name || !school) {
        showQuickMessage(`Vyplň jméno a školu pro hráče ${i + 1}`);
        return;
      }
      players.push({
        id: i,
        name,
        school,
        mode: selectedMode,
        avatar: registrations[i].avatar,
        color: PLAYER_COLORS[i % PLAYER_COLORS.length],
        coins: rules.startCoins ?? 10,
        tile: 0,
        finished: false,
        skipTurn: false,
        doubleNext: false,
        diceBoost: 0,
        shield: false,
        rescueUsed: false,
        streak: 0,
        maxStreak: 0,
        turnsPlayed: 0,
        correctAnswers: 0,
        totalQuizzes: 0,
        rank: null,
        visited: new Set([0]),
        apiId: null,
        gameId: null,
        sessionToken: null
      });
      initLearning(players[players.length - 1]);
    }

    // API registration (best effort, non-blocking fallback if offline)
    for (const p of players) {
      const reg = await registerPlayer(p.name, p.school);
      if (reg && reg.player_id) {
        p.apiId = reg.player_id;
        const session = await startGameSession(p.apiId, p.mode);
        if (session && session.game_id) {
          p.gameId = session.game_id;
          p.sessionToken = session.session_token;
        }
      }
    }

    buildBoard();
    showScreen('gameboard');
    await startGame(players, selectedMode, !!document.getElementById('quick-mode')?.checked);
  } finally {
    if (playBtn) {
      playBtn.disabled = false;
      playBtn.textContent = '🚀 Začít hru';
    }
  }
}
