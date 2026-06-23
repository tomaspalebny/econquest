/* ============================================================
   ECONQUEST v4 — Board Renderer
   ============================================================ */

import { tilePositions, tileTypes, tileEmojis, checkpoints, PLAYER_COLORS, AVATARS } from './game-data.js';
import { gameState } from './game-engine.js';

export function buildBoard() {
  const boardMap = document.getElementById('board-map');
  if (!boardMap) return;
  // Keep background image
  const bg = boardMap.querySelector('.board-bg');
  boardMap.innerHTML = '';
  if (bg) boardMap.appendChild(bg);

  // SVG path connector
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('class', 'board-svg');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('viewBox', '0 0 100 100');

  const path = document.createElementNS(svgNs, 'path');
  path.setAttribute('class', 'path-line');
  let d = '';
  tilePositions.forEach((pos, i) => {
    d += (i === 0 ? 'M' : 'L') + `${pos.x} ${pos.y}`;
  });
  path.setAttribute('d', d);
  svg.appendChild(path);
  boardMap.appendChild(svg);

  // Tile markers
  tilePositions.forEach((pos, i) => {
    const type = tileTypes[i];
    const marker = document.createElement('div');
    marker.className = `tile-marker type-${type}`;
    marker.dataset.tile = i;
    marker.style.left = `${pos.x}%`;
    marker.style.top = `${pos.y}%`;
    marker.innerHTML = `<div class="tile-circle"><span>${tileEmojis[type] || i}</span></div>`;
    marker.title = checkpoints[i]?.name || `Pole ${i}`;
    marker.addEventListener('click', () => showTileInfo(i));
    boardMap.appendChild(marker);
  });

  // Checkpoint labels
  Object.entries(checkpoints).forEach(([idx, cp]) => {
    const pos = tilePositions[idx];
    if (!pos) return;
    const label = document.createElement('div');
    label.className = 'checkpoint-label';
    label.textContent = cp.name;
    label.style.left = `${pos.x}%`;
    label.style.top = `${pos.y - 3}%`;
    boardMap.appendChild(label);
  });

  // Tokens container
  const tokens = document.createElement('div');
  tokens.id = 'tokens-layer';
  tokens.style.position = 'absolute';
  tokens.style.inset = '0';
  tokens.style.zIndex = '10';
  boardMap.appendChild(tokens);
}

export function showTileInfo(index) {
  const cp = checkpoints[index];
  if (!cp) return;
  alert(`${cp.name}\n${cp.desc}`);
}

export function updateTileStates() {
  document.querySelectorAll('.tile-marker').forEach(m => {
    const idx = parseInt(m.dataset.tile, 10);
    const anyCurrent = gameState.players.some(p => p.tile === idx && !p.finished);
    m.classList.toggle('current', anyCurrent);
    const anyVisited = gameState.players.some(p => p.visited?.has?.(idx));
    m.classList.toggle('visited', anyVisited && !anyCurrent);
  });
}

export function moveToken(player, tileIndex, duration = 600) {
  const tokensLayer = document.getElementById('tokens-layer');
  if (!tokensLayer) return;
  let token = document.getElementById(`token-${player.id}`);
  if (!token) {
    token = document.createElement('div');
    token.id = `token-${player.id}`;
    token.className = 'player-token';
    token.textContent = AVATARS[player.avatar] || player.avatar;
    token.style.backgroundColor = player.color;
    tokensLayer.appendChild(token);
  }
  const pos = tilePositions[tileIndex];
  if (!pos) return;
  const offset = getTokenOffset(player.id, gameState.players.length);
  token.style.transitionDuration = `${duration}ms`;
  token.style.left = `calc(${pos.x}% + ${offset.x}px)`;
  token.style.top = `calc(${pos.y}% + ${offset.y}px)`;
}

function getTokenOffset(id, total) {
  const radius = 12;
  if (total <= 1) return {x:0, y:0};
  const angle = (id / total) * 2 * Math.PI;
  return {x: Math.cos(angle) * radius, y: Math.sin(angle) * radius};
}

export function renderHUD() {
  const player = gameState.players[gameState.currentPlayer];
  if (!player) return;
  const avatarEl = document.getElementById('hud-avatar');
  const nameEl = document.getElementById('hud-name');
  const schoolEl = document.getElementById('hud-school');
  const coinsEl = document.getElementById('hud-coins');
  const tileEl = document.getElementById('hud-tile');

  if (avatarEl) avatarEl.textContent = player.avatar;
  if (nameEl) nameEl.textContent = player.name;
  if (schoolEl) schoolEl.textContent = schoolName(player.school);
  if (coinsEl) coinsEl.textContent = player.coins;
  if (tileEl) tileEl.textContent = player.tile;

  const tabs = document.getElementById('hud-players');
  if (tabs) {
    tabs.innerHTML = gameState.players.map((p, i) =>
      `<div class="hud-player-tab${i === gameState.currentPlayer ? ' active-tab' : ''}">
        <span>${p.avatar}</span><span>${p.coins}🪙</span>
      </div>`
    ).join('');
  }
}

function schoolName(key) {
  const map = {gymnazium:'Gymnázium', stredni:'Střední škola', vysoka:'Vysoká škola', jine:'Jiné'};
  return map[key] || key;
}

export function scrollToPlayer(player) {
  const boardArea = document.getElementById('board-area');
  if (!boardArea) return;
  const pos = tilePositions[player.tile];
  if (!pos) return;
  const scrollY = (pos.y / 100) * boardArea.scrollHeight - boardArea.clientHeight / 2;
  boardArea.scrollTo({top: Math.max(0, scrollY), behavior: 'smooth'});
}
