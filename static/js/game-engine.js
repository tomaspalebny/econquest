/* ============================================================
   ECONQUEST v4 — Game Engine
   ============================================================ */

import { tileTypes, AVATARS } from './game-data.js';
import { showScreen } from './screen-manager.js';
import { updateTileStates, renderHUD, scrollToPlayer } from './board-renderer.js';
import { playSound } from './audio.js';
import { finishGame as finishGameApi } from './api-client.js';
import { rollDice } from './dice.js';
import { showStoryIntro, checkChapter, showStoryFinale, getPassPhoneMessage } from './story.js';

export const gameState = {
  players: [],
  currentPlayer: 0,
  gameOver: false,
  tiles: [],
  lastRoll: null,
  messageQueue: []
};

export function setGameTiles(types) {
  gameState.tiles = types;
}

export async function startGame(players) {
  gameState.players = players;
  gameState.currentPlayer = 0;
  gameState.gameOver = false;
  gameState.lastRoll = null;

  // Show story intro before the game begins
  await showStoryIntro();

  updateTileStates();
  renderHUD();
  scrollToPlayer(players[0]);
}

export function nextTurn() {
  if (gameState.gameOver) return;
  const player = gameState.players[gameState.currentPlayer];
  if (player && player.skipTurn) {
    showQuickMessage(`${player.name} přeskakuje kolo`);
    player.skipTurn = false;
  }

  advancePlayerIndex();
  if (gameState.gameOver) return;
  const next = gameState.players[gameState.currentPlayer];

  if (next.skipTurn) {
    showQuickMessage(`${next.name} přeskakuje kolo`);
    next.skipTurn = false;
    setTimeout(nextTurn, 1200);
    return;
  }

  // Multiplayer: show "pass the phone" screen between turns
  if (gameState.players.length > 1 && !next.finished) {
    showPassPhone(next);
  } else {
    applyNextTurn();
  }
}

function applyNextTurn() {
  const next = gameState.players[gameState.currentPlayer];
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
  const total = gameState.players.length;
  for (let i = 0; i < total; i++) {
    gameState.currentPlayer = (gameState.currentPlayer + 1) % total;
    if (!gameState.players[gameState.currentPlayer].finished) break;
  }
  if (gameState.players.every(p => p.finished)) {
    endGame();
  }
}

function endGame() {
  gameState.gameOver = true;
  const ranked = [...gameState.players].sort((a, b) => (a.rank || 999) - (b.rank || 999) || b.coins - a.coins);
  showEndScreen(ranked);

  // Show story finale for the winner
  const winner = ranked[0];
  if (winner) showStoryFinale(1, winner.coins);

  // Report each player to the backend using their own session.
  for (const p of ranked) {
    if (p.gameId && p.sessionToken && p.apiId) {
      const finalScore = p.coins;
      const maxStreak = p.maxStreak || 0;
      finishGameApi(p.gameId, p.sessionToken, p.apiId, finalScore, p.coins, p.visited.size, maxStreak).catch((e) => console.warn('finishGame failed:', e));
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
  setTimeout(() => { div.classList.remove('show'); setTimeout(() => div.remove(), 300); }, 1800);
}

function showEndScreen(ranked) {
  const winner = ranked[0];
  document.getElementById('end-winner') && (document.getElementById('end-winner').textContent = `Vyhrál ${winner.name}!`);
  document.getElementById('end-subtitle') && (document.getElementById('end-subtitle').textContent = `Gratulujeme, ${winner.name}, zvítězil jsi s ${winner.coins} EcoCoiny!`);

  const stats = document.getElementById('end-stats');
  if (stats) {
    stats.innerHTML = `
      <div class="end-stat"><div class="val">${winner.name}</div><div class="label">Vítěz</div></div>
      <div class="end-stat"><div class="val">${winner.coins}</div><div class="label">EcoCoiny</div></div>
      <div class="end-stat"><div class="val">${winner.tile}</div><div class="label">Políčka</div></div>
      <div class="end-stat"><div class="val">${AVATAR_NAMES[winner.avatar] || winner.avatar}</div><div class="label">Avatar</div></div>
    `;
  }

  const motivation = document.getElementById('end-motivation');
  if (motivation) {
    motivation.innerHTML = getMotivationText(ranked, winner);
  }

  showScreen('endscreen');
}

function getMotivationText(ranked, winner) {
  if (ranked.length > 1) {
    const second = ranked[1];
    const diff = winner.coins - second.coins;
    if (diff <= 2) return `To bylo těsné! ${winner.name} zvítězil jen o <strong>${diff} EcoCoin</strong>. Příště to můžeš být ty!`;
  }
  return `${winner.name} prokázal skvělé ekonomické myšlení. Investice, kvízy i štěstí se sešly v jeden dokonalý mix!`;
}

export function resetGame() {
  showScreen('landing');
}

export function launchConfetti() {
  const container = document.getElementById('confetti-container') || document.body;
  const colors = ['#0000DC','#E50064','#F0AB00','#22c55e','#06B6D4'];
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
  const btnDice = document.getElementById('btn-dice');
  if (btnDice) btnDice.addEventListener('click', rollDice);

  document.getElementById('btn-end-replay')?.addEventListener('click', () => window.location.reload());
  document.getElementById('btn-end-menu')?.addEventListener('click', resetGame);
  document.getElementById('btn-end-leaderboard')?.addEventListener('click', () => showScreen('leaderboard'));
}

const AVATAR_NAMES = {
  '😎':'Cool student','🤓':'Šprťouchlata','🧑‍💼':'Budoucí CEO','👩‍🎓':'Absolventka',
  '🦊':'Lišák','🐱':'Kočka','🎮':'Hráč','🚀':'Raketa','🌟':'Hvězda','💎':'Diamant',
  '🎯':'Terč','🧠':'Mozek'
};
