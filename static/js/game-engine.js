/* ============================================================
   ECONQUEST v4 — Game Engine
   ============================================================ */

import { AVATARS, rules } from './game-data.js';
import { escapeHtml } from './util.js';
import { renderTranscript, downloadCheatSheet } from './learning.js';
import { showScreen } from './screen-manager.js';
import { updateTileStates, renderHUD, scrollToPlayer, moveToken } from './board-renderer.js';
import { playSound } from './audio.js';
import { finishGame as finishGameApi, logGameEvent, saveLocalResult } from './api-client.js';
import { rollDice, rolling } from './dice.js';
import { showStoryIntro, showStoryFinale, getPassPhoneMessage, resetStory } from './story.js';
import { openShopModal, openConfirmModal, resetModalHistory } from './modal.js';

export const gameState = {
  players: [],
  currentPlayer: 0,
  gameOver: false,
  mode: 'maturant',
  tiles: [],
  lastRoll: null,
  quick: false,
  auctionDone: false
};

export function setGameTiles(types) {
  gameState.tiles = types;
}

export async function startGame(players, mode = 'maturant', quick = false) {
  gameState.players = players;
  gameState.quick = quick;
  gameState.auctionDone = false;
  gameState.currentPlayer = 0;
  gameState.gameOver = false;
  gameState.mode = mode;
  gameState.lastRoll = null;

  resetStory();
  resetModalHistory();

  // Place all players visibly on tile 0 right away
  for (const p of players) {
    moveToken(p, 0, 0);
  }
  updateTileStates();
  renderHUD();
  scrollToPlayer(players[0]);

  // Show story intro before the first roll
  await showStoryIntro(mode);
}

/**
 * Apply a coin change, respecting Protiinflační štít, low-coin rescue,
 * and logging to backend so the leaderboard verifies the score.
 */
export function applyCoinDelta(player, delta, eventType, tile, correct = null) {
  let actualDelta = delta;
  let shielded = false;

  if (delta < 0 && player.shield) {
    player.shield = false;
    actualDelta = 0;
    shielded = true;
    showQuickMessage('🛡️ Protiinflační štít tě zachránil před ztrátou!');
  }

  player.coins += actualDelta;

  if (player.gameId && player.sessionToken) {
    logGameEvent(player.gameId, player.sessionToken, eventType, tile, correct, actualDelta)
      .catch(() => {/* non-blocking */});
  }

  // Emergency scholarship if player hits 0 or below once
  if (player.coins <= 0 && !player.rescueUsed) {
    player.rescueUsed = true;
    const rescue = rules.rescue;
    player.coins += rescue;
    showQuickMessage('🆘 Stipendium z nouze! MUNI tě nenechá na suchu (+4 🪙)');
    if (player.gameId && player.sessionToken) {
      logGameEvent(player.gameId, player.sessionToken, 'rescue', tile, null, rescue)
        .catch(() => {/* non-blocking */});
    }
  }

  renderHUD();
  return { actualDelta, shielded };
}

export function nextTurn() {
  if (gameState.gameOver) return;

  advancePlayerIndex();
  if (gameState.gameOver) return;

  const next = gameState.players[gameState.currentPlayer];
  if (next.skipTurn) {
    showQuickMessage(`⏸️ ${next.name} vynechává tohle kolo`);
    next.skipTurn = false;
    setTimeout(nextTurn, 1100);
    return;
  }

  if (gameState.players.length > 1 && !next.finished) {
    showPassPhone(next);
  } else {
    applyNextTurn();
  }
}

function applyNextTurn() {
  const next = gameState.players[gameState.currentPlayer];
  updateTileStates();
  renderHUD();
  scrollToPlayer(next);
}

function showPassPhone(player) {
  const overlay = document.getElementById('pass-phone-overlay');
  const avatarEl = document.getElementById('pass-phone-avatar');
  const titleEl = document.getElementById('pass-phone-title');
  const tapBtn = document.getElementById('pass-phone-tap');

  if (!overlay) {
    applyNextTurn();
    return;
  }

  const playerColor = player.color || '#0000DC';
  avatarEl.textContent = AVATARS[player.avatar] || '🎲';
  avatarEl.style.background = playerColor;
  titleEl.textContent = getPassPhoneMessage(player.name);
  tapBtn.style.background = playerColor;
  overlay.classList.add('show');

  const handler = () => {
    overlay.classList.remove('show');
    tapBtn.removeEventListener('click', handler);
    applyNextTurn();
  };
  tapBtn.addEventListener('click', handler);
}

function advancePlayerIndex() {
  if (gameState.players.every(p => p.finished)) {
    endGame();
    return;
  }
  const total = gameState.players.length;
  for (let i = 0; i < total; i++) {
    gameState.currentPlayer = (gameState.currentPlayer + 1) % total;
    if (!gameState.players[gameState.currentPlayer].finished) break;
  }
}

function endGame() {
  gameState.gameOver = true;
  const ranked = [...gameState.players].sort((a, b) => b.coins - a.coins || (a.rank || 999) - (b.rank || 999));
  showEndScreen(ranked);

  const winner = ranked[0];
  if (winner) showStoryFinale(1, winner.coins, gameState.mode);

  for (const p of ranked) {
    if (p.gameId && p.sessionToken && p.apiId) {
      finishGameApi(p.gameId, p.sessionToken, p.apiId, p.coins, p.coins, p.turnsPlayed || p.visited.size, p.maxStreak || 0)
        .catch((e) => console.warn('finishGame failed:', e));
    } else {
      saveLocalResult({ nickname: p.name, school: p.school, mode: p.mode, final_score: p.coins,
        turns_played: p.turnsPlayed, max_streak: p.maxStreak });
    }
  }
  playSound('victory');
  launchConfetti();
}

export function showQuickMessage(text) {
  const existing = document.querySelector('.quick-message');
  if (existing) existing.remove();
  const div = document.createElement('div');
  div.className = 'quick-message';
  div.textContent = text;
  document.body.appendChild(div);
  requestAnimationFrame(() => div.classList.add('show'));
  setTimeout(() => { div.classList.remove('show'); setTimeout(() => div.remove(), 300); }, 2200);
}

function getEconomistArchetype(player) {
  const acc = player.totalQuizzes > 0 ? player.correctAnswers / player.totalQuizzes : 0;
  const risky = (player.riskChoices || []).some(r => r.bestEv - r.ev > 1);
  if (acc >= 0.75 && player.maxStreak >= 3) return player.mode === 'student' ? '🧠 Mezní hodnotitel z Lipové' : '🧠 Kvízový mág z Lipové';
  if (player.coins >= 22) return risky ? '🎰 Brněnský hazardér s kliky' : '🦈 Brněnský Warren Buffett';
  if (player.job || player.jobDone) return '📦 Homo laborans ze skladu';
  if (player.rank === 1) return '🚋 Pán brněnské šaliny';
  return '🎓 Odolný ekonomický průzkumník';
}

function showEndScreen(ranked) {
  const winner = ranked[0];
  const winnerTitle = document.getElementById('end-winner');
  const winnerSub = document.getElementById('end-subtitle');
  if (winnerTitle) winnerTitle.textContent = ranked.length > 1 ? `Vítězí ${winner.name}!` : `Cíl dosažen, ${winner.name}!`;
  if (winnerSub) winnerSub.textContent = `${getEconomistArchetype(winner)} • ${winner.coins} EcoCoinů`;

  const stats = document.getElementById('end-stats');
  if (stats) {
    const acc = winner.totalQuizzes > 0 ? Math.round((winner.correctAnswers / winner.totalQuizzes) * 100) : 100;
    const standingsHtml = ranked.length > 1
      ? `<div class="end-standings">${ranked.map((p, i) =>
          `<div class="end-standing-row"><span>${i + 1}. ${AVATARS[p.avatar] || ''} ${escapeHtml(p.name)}</span><strong>${p.coins} 🪙</strong></div>`
        ).join('')}</div>`
      : '';
    stats.innerHTML = `
      <div class="end-stat"><div class="val">${winner.coins} 🪙</div><div class="label">Skóre</div></div>
      <div class="end-stat"><div class="val">${acc}%</div><div class="label">Úspěšnost kvízů</div></div>
      <div class="end-stat"><div class="val">${winner.maxStreak || 0}×</div><div class="label">Nejdelší série</div></div>
      <div class="end-stat"><div class="val">${winner.turnsPlayed || 1}</div><div class="label">Počet tahů</div></div>
      ${standingsHtml}
      <div class="end-transcripts">${ranked.map((p, i) => `${renderTranscript(p)}
        <button type="button" class="btn-secondary btn-cheatsheet" data-idx="${i}">📄 Stáhnout tahák pojmů</button>`).join('')}</div>
    `;
    stats.querySelectorAll('.btn-cheatsheet').forEach(btn => {
      btn.addEventListener('click', () => downloadCheatSheet(ranked[Number(btn.dataset.idx)]));
    });
  }

  const ctaEl = document.querySelector('.end-cta-muni');
  if (ctaEl) {
    if (gameState.mode === 'maturant') {
      ctaEl.innerHTML = `Bavila tě ekonomie v praxi? Přijď se podívat na Den otevřených dveří (22. 1. 2027) nebo mrkni na obory na <a href="https://www.econ.muni.cz/pro-uchazece" target="_blank" rel="noopener">econ.muni.cz/pro-uchazece</a> 🎓`;
    } else if (gameState.mode === 'employee') {
      ctaEl.innerHTML = `Díky za skvělou reprezentaci ECON MUNI! Teď zpátky ke grantům, výuce nebo k zaslouženému kafi na Lipové 💙 <a href="https://www.econ.muni.cz/o-fakulte" target="_blank" rel="noopener">O fakultě</a>`;
    } else {
      ctaEl.innerHTML = `Případ uzavřen. Teď už jen přežít další zápis v ISu. Výpis výše ti řekne, co zopakovat před zkouškou. <a href="https://www.econ.muni.cz" target="_blank" rel="noopener">ECON MUNI</a> 💙`;
    }
  }

  showScreen('endscreen');
}

export function resetGame() {
  gameState.gameOver = true;
  gameState.players = [];
  showScreen('landing');
}

export function launchConfetti() {
  const container = document.getElementById('confetti-container') || document.body;
  const colors = ['#0000DC', '#E50064', '#F0AB00', '#22c55e', '#06B6D4'];
  for (let i = 0; i < 80; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = `${Math.random() * 100}vw`;
    el.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    el.style.animationDuration = `${2 + Math.random() * 2}s`;
    el.style.animationDelay = `${Math.random() * 1.5}s`;
    el.style.transform = `rotate(${Math.random() * 360}deg)`;
    container.appendChild(el);
  }
  setTimeout(() => container.querySelectorAll('.confetti-piece').forEach(e => e.remove()), 5000);
}

export function setupGameControls() {
  document.getElementById('btn-dice')?.addEventListener('click', rollDice);

  document.getElementById('btn-shop')?.addEventListener('click', () => {
    if (rolling || gameState.gameOver) return;
    const player = gameState.players[gameState.currentPlayer];
    if (player && !player.finished) openShopModal(player);
  });

  document.getElementById('btn-hud-help')?.addEventListener('click', () => {
    showScreen('howtoplay');
  });

  document.getElementById('btn-hud-menu')?.addEventListener('click', async () => {
    if (rolling) return;
    const ok = await openConfirmModal(
      'Vrátit se do hlavního menu?',
      'Rozehraná partie bude ukončena. Pokud chceš jen mrknout na pravidla, použij otazník vpravo nahoře.'
    );
    if (ok) resetGame();
  });

  document.getElementById('btn-end-replay')?.addEventListener('click', () => showScreen('registration'));
  document.getElementById('btn-end-menu')?.addEventListener('click', resetGame);
  document.getElementById('btn-end-leaderboard')?.addEventListener('click', () => showScreen('leaderboard'));
}
