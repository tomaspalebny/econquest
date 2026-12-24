/* ============================================================
   ECONQUEST v4 — 3D Dice
   ============================================================ */

import { gameState } from './game-engine.js';
import { playSound } from './audio.js';
import { moveToken, updateTileStates, renderHUD, scrollToPlayer } from './board-renderer.js';
import { handleTile } from './modal.js';
import { handleJobTurn } from './specials.js';
import { nextTurn } from './game-engine.js';
import { rules } from './game-data.js';

// Rotations that bring each face to the front (matching CSS .face-1..6 transforms):
// face-1: Y(0) -> (0,0), face-2: Y(180) -> (0,180), face-3: Y(90) -> (0,-90),
// face-4: Y(-90) -> (0,90), face-5: X(90) -> (-90,0), face-6: X(-90) -> (90,0)
const FACE_ROTATIONS = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: 180 },
  3: { x: 0, y: -90 },
  4: { x: 0, y: 90 },
  5: { x: -90, y: 0 },
  6: { x: 90, y: 0 }
};

export let rolling = false;

export async function rollDice() {
  if (rolling || !gameState || gameState.gameOver) return;
  const player = gameState.players[gameState.currentPlayer];
  if (!player || player.finished || player.skipTurn) return;

  rolling = true;
  player.turnsPlayed = (player.turnsPlayed || 0) + 1;

  const btn = document.getElementById('btn-dice');
  const shopBtn = document.getElementById('btn-shop');
  if (btn) btn.disabled = true;
  if (shopBtn) shopBtn.disabled = true;
  const unlock = () => { rolling = false; if (btn) btn.disabled = false; if (shopBtn) shopBtn.disabled = false; };

  // Brigáda: hráč může místo hodu odpracovat směnu.
  if (await handleJobTurn(player)) {
    unlock();
    nextTurn();
    return;
  }

  playSound('dice');
  const overlay = document.getElementById('dice-overlay');
  const cube = document.getElementById('dice-cube');
  const resultEl = document.getElementById('dice-result-number');
  if (overlay) overlay.classList.add('show');
  if (resultEl) resultEl.classList.remove('show');

  // Spin animation
  if (cube) {
    cube.style.transition = 'transform 0.9s cubic-bezier(0.34,1.56,0.64,1)';
    cube.style.transform = `rotateX(${Math.random() * 720}deg) rotateY(${Math.random() * 720}deg)`;
  }

  await new Promise(r => setTimeout(r, 700));

  const baseRoll = Math.floor(Math.random() * 6) + 1;
  let totalSteps = baseRoll;
  let label = String(baseRoll);

  if (player.doubleNext) {
    totalSteps *= 2;
    label = `${baseRoll} × 2 = ${totalSteps}`;
    player.doubleNext = false;
  }
  if (player.diceBoost > 0) {
    totalSteps += player.diceBoost;
    label = `${label} + ${player.diceBoost} = ${totalSteps}`;
    player.diceBoost = 0;
  }
  if (gameState.quick) {
    totalSteps += rules.quick.diceBonus;
    label = `${label} + ${rules.quick.diceBonus} = ${totalSteps}`;
  }

  const rotation = FACE_ROTATIONS[baseRoll];
  if (cube) {
    const extraX = (Math.floor(Math.random() * 3) + 1) * 360;
    const extraY = (Math.floor(Math.random() * 3) + 1) * 360;
    cube.style.transition = 'transform 0.75s cubic-bezier(0.16,1,0.3,1)';
    cube.style.transform = `rotateX(${rotation.x + extraX}deg) rotateY(${rotation.y + extraY}deg)`;
  }

  await new Promise(r => setTimeout(r, 800));

  if (resultEl) {
    resultEl.textContent = label;
    resultEl.classList.add('show');
  }
  playSound('roll');

  await new Promise(r => setTimeout(r, 750));
  if (overlay) overlay.classList.remove('show');
  if (resultEl) resultEl.classList.remove('show');

  await new Promise(r => setTimeout(r, 250));
  try {
    await handleMove(player, totalSteps);
  } finally {
    unlock();
  }
}

export async function handleMove(player, steps) {
  const target = Math.min(player.tile + steps, gameState.tiles.length - 1);
  for (let i = player.tile + 1; i <= target; i++) {
    moveToken(player, i, 220);
    player.visited.add(i);
    await new Promise(r => setTimeout(r, 200));
  }
  player.tile = target;
  updateTileStates();
  renderHUD();
  scrollToPlayer(player);
  await new Promise(r => setTimeout(r, 250));
  await handleTile(player, target);
}
