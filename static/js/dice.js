/* ============================================================
   ECONQUEST v4 — 3D Dice
   ============================================================ */

import { gameState } from './game-engine.js';
import { playSound } from './audio.js';
import { moveToken, updateTileStates, renderHUD, scrollToPlayer } from './board-renderer.js';
import { handleTile } from './modal.js';

const FACE_ROTATIONS = {
  1: {x:-20, y:20}, 2: {x:-20, y:200}, 3: {x:-20, y:110},
  4: {x:-20, y:-70}, 5: {x:-110, y:20}, 6: {x:70, y:20}
};

export let rolling = false;

export async function rollDice() {
  if (rolling || !gameState || gameState.gameOver) return;
  const player = gameState.players[gameState.currentPlayer];
  if (!player || player.finished || player.skipTurn) return;

  rolling = true;
  const btn = document.getElementById('btn-dice');
  if (btn) btn.disabled = true;

  playSound('dice');
  const overlay = document.getElementById('dice-overlay');
  const cube = document.getElementById('dice-cube');
  const resultEl = document.getElementById('dice-result-number');
  if (overlay) overlay.classList.add('show');
  if (resultEl) resultEl.classList.remove('show');

  // Animate
  if (cube) {
    cube.style.transition = 'transform 1s cubic-bezier(0.34,1.56,0.64,1)';
    cube.style.transform = `rotateX(${Math.random()*720}deg) rotateY(${Math.random()*720}deg)`;
  }

  await new Promise(r => setTimeout(r, 800));

  let roll = Math.floor(Math.random() * 6) + 1;
  if (player.doubleNext) {
    roll *= 2;
    player.doubleNext = false;
  }
  const rotation = FACE_ROTATIONS[Math.min(roll, 6)];
  if (cube) {
    const extra = Math.floor(Math.random()*4) * 360;
    cube.style.transition = 'transform 0.8s cubic-bezier(0.16,1,0.3,1)';
    cube.style.transform = `rotateX(${rotation.x + extra}deg) rotateY(${rotation.y + extra}deg)`;
  }

  await new Promise(r => setTimeout(r, 900));

  if (resultEl) {
    resultEl.textContent = roll;
    resultEl.classList.add('show');
  }
  playSound('roll');

  await new Promise(r => setTimeout(r, 800));
  if (overlay) overlay.classList.remove('show');
  if (resultEl) resultEl.classList.remove('show');

  await new Promise(r => setTimeout(r, 500));
  await handleMove(player, roll);

  rolling = false;
  if (btn) btn.disabled = false;
}

export async function handleMove(player, steps) {
  const target = Math.min(player.tile + steps, gameState.tiles.length - 1);
  for (let i = player.tile + 1; i <= target; i++) {
    moveToken(player, i, 250);
    player.visited.add(i);
    await new Promise(r => setTimeout(r, 220));
  }
  player.tile = target;
  updateTileStates();
  renderHUD();
  scrollToPlayer(player);
  await new Promise(r => setTimeout(r, 300));
  await handleTile(player, target);
}
