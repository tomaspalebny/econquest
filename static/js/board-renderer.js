/* ============================================================
   ECONQUEST v4 — Board Renderer
   ============================================================ */

import { tilePositions, tileTypes, tileEmojis, checkpoints, AVATARS } from './game-data.js';
import { gameState } from './game-engine.js';
import { escapeHtml } from './util.js';

const TILE_INFO = {
  start: { title: 'Start — U šaliny před Hlavákem', desc: 'Tady začíná tvoje cesta Brnem na ECON MUNI.' },
  finish: { title: 'Cíl — ECON MUNI (Lipová 41a)', desc: 'Ekonomicko-správní fakulta MUNI. První v cíli bere +5 🪙, druhý +3 🪙, třetí +1 🪙!' },
  quiz: { title: 'Ekonomický kvíz', desc: 'Správná odpověď přinese EcoCoiny. Série 3 správných v řadě dává +2 🪙 bonus!' },
  event: { title: 'Brněnská událost', desc: 'Situace ze života v Brně. Každá volba má své ekonomické důsledky.' },
  invest: { title: 'Investiční příležitost', desc: 'Zhodnoť své EcoCoiny — nebo zjisti, co znamená riziko.' },
  chance: { title: 'Šance / Náhoda', desc: 'Někdy najdeš stovku v zimní bundě, jindy ti ujede poslední noční rozjezd.' },
  rest: { title: 'Studentská pauza', desc: 'Chvíle na kafe nebo rohlík v parku. +1 🪙 za odpočinek.' },
  boost: { title: 'Zelená vlna / Zkratka', desc: 'Šalina má přednost! Posuneš se o 3 pole dopředu.' },
  setback: { title: 'Výluka / Zdržení', desc: 'Brněnské silnice překvapí. Vracíš se o 3 pole zpět.' },
  double: { title: 'Dvojnásobný hod', desc: 'Příští hod kostkou se zdvojnásobí!' },
  checkpoint: { title: 'Brněnský checkpoint', desc: 'Významné místo na trase. Zastav se a zjisti ekonomickou zajímavost (+1 🪙).' }
};

export function buildBoard() {
  const boardMap = document.getElementById('board-map');
  if (!boardMap) return;
  const bg = boardMap.querySelector('.board-bg');
  boardMap.innerHTML = '';
  if (bg) boardMap.appendChild(bg);

  // Subtle connector line under markers (illustration already has the circle path)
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

  // Tile markers aligned directly onto the illustrated board circles
  tilePositions.forEach((pos, i) => {
    const type = tileTypes[i];
    const marker = document.createElement('div');
    marker.className = `tile-marker type-${type}`;
    marker.dataset.tile = i;
    marker.style.left = `${pos.x}%`;
    marker.style.top = `${pos.y}%`;
    marker.innerHTML = `<div class="tile-circle"><span>${tileEmojis[type] || i}</span></div>`;
    marker.title = checkpoints[i]?.name || TILE_INFO[type]?.title || `Pole ${i}`;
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
    // Offset label slightly below/above so it doesn't cover the circle itself
    label.style.top = `${Math.min(pos.y + 2.4, 96)}%`;
    boardMap.appendChild(label);
  });

  // Tokens container
  const tokens = document.createElement('div');
  tokens.id = 'tokens-layer';
  tokens.style.position = 'absolute';
  tokens.style.inset = '0';
  tokens.style.zIndex = '10';
  tokens.style.pointerEvents = 'none';
  boardMap.appendChild(tokens);
}

export function showTileInfo(index) {
  const cp = checkpoints[index];
  const type = tileTypes[index];
  const info = TILE_INFO[type] || { title: `Pole ${index}`, desc: '' };
  const overlay = document.getElementById('modal-overlay');
  const card = document.getElementById('modal-card');
  if (!overlay || !card) return;

  const title = cp ? cp.name : info.title;
  const desc = cp ? cp.desc : info.desc;
  const tip = cp?.tip ? `<div class="modal-tip">🎓 <strong>ECON MUNI tip:</strong> ${cp.tip}</div>` : '';
  const imgHtml = cp?.image ? `<img class="modal-image" src="${cp.image}" alt="${title}">` : '';

  card.innerHTML = `
    ${imgHtml}
    <div class="modal-body">
      <span class="modal-badge ${type}">${tileEmojis[type] || '📍'} Pole ${index}</span>
      <div class="modal-title">${title}</div>
      <div class="modal-desc">${desc}</div>
      ${tip}
      <button type="button" class="btn-continue" id="tile-info-close">Zavřít</button>
    </div>`;
  overlay.classList.add('show');
  document.getElementById('tile-info-close')?.addEventListener('click', () => {
    overlay.classList.remove('show');
  }, { once: true });
}

export function updateTileStates() {
  const activePlayer = gameState.players[gameState.currentPlayer];
  document.querySelectorAll('.tile-marker').forEach(m => {
    const idx = parseInt(m.dataset.tile, 10);
    const anyCurrent = gameState.players.some(p => p.tile === idx && !p.finished);
    m.classList.toggle('current', anyCurrent);
    const anyVisited = gameState.players.some(p => p.visited?.has?.(idx));
    m.classList.toggle('visited', anyVisited && !anyCurrent);
  });

  // Highlight active player's token
  document.querySelectorAll('.player-token').forEach(t => {
    t.classList.toggle('active-token', activePlayer && t.id === `token-${activePlayer.id}`);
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
    token.title = player.name;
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
  if (total <= 1) return { x: 0, y: 0 };
  const radius = 10;
  const angle = (id / total) * 2 * Math.PI - Math.PI / 2;
  return { x: Math.round(Math.cos(angle) * radius), y: Math.round(Math.sin(angle) * radius) };
}

export function renderHUD() {
  const player = gameState.players[gameState.currentPlayer];
  if (!player) return;

  const avatarEl = document.getElementById('hud-avatar');
  const nameEl = document.getElementById('hud-name');
  const schoolEl = document.getElementById('hud-school');
  const coinsEl = document.getElementById('hud-coins');
  const tileEl = document.getElementById('hud-tile');
  const turnNameEl = document.getElementById('dice-turn-name');
  const buffsEl = document.getElementById('dice-buffs');

  const avatarEmoji = AVATARS[player.avatar] || player.avatar || '😎';
  const totalTiles = Math.max(1, (gameState.tiles?.length || 64) - 1);

  if (avatarEl) {
    avatarEl.textContent = avatarEmoji;
    avatarEl.style.background = player.color || 'var(--muni)';
  }
  if (nameEl) nameEl.textContent = player.name;
  if (schoolEl) schoolEl.textContent = `${modeLabel(player.mode)} • ${schoolName(player.school)}`;
  if (coinsEl) coinsEl.textContent = player.coins;
  if (tileEl) tileEl.textContent = `${player.tile}/${totalTiles}`;
  if (turnNameEl) turnNameEl.textContent = `${avatarEmoji} ${player.name}`;

  if (buffsEl) {
    const badges = [];
    if (player.diceBoost > 0) badges.push(`<span class="buff-pill">🚀 +${player.diceBoost}</span>`);
    if (player.doubleNext) badges.push(`<span class="buff-pill">✖️2 hod</span>`);
    if (player.shield) badges.push(`<span class="buff-pill">🛡️ Štít</span>`);
    if (player.streak >= 2) badges.push(`<span class="buff-pill streak">🔥 ${player.streak}× série</span>`);
    buffsEl.innerHTML = badges.join('');
  }

  const tabs = document.getElementById('hud-players');
  if (tabs) {
    tabs.innerHTML = gameState.players.map((p, i) => {
      const em = AVATARS[p.avatar] || p.avatar || '😎';
      return `<div class="hud-player-tab${i === gameState.currentPlayer ? ' active-tab' : ''}" title="${escapeHtml(p.name)}">
        <span>${em}</span><span>${p.coins}🪙</span>
      </div>`;
    }).join('');
  }
}

function modeLabel(mode) {
  if (mode === 'employee') return '👔 Zaměstnanec';
  return mode === 'student' ? '📚 Student' : '🎓 Uchazeč';
}

function schoolName(key) {
  const map = {
    gymnazium: 'Gymnázium',
    stredni: 'Střední škola',
    econ_muni: 'ECON MUNI',
    vysoka: 'Vysoká škola',
    jine: 'Veřejnost'
  };
  return map[key] || key;
}

export function scrollToPlayer(player) {
  const boardArea = document.getElementById('board-area');
  if (!boardArea) return;
  const pos = tilePositions[player.tile];
  if (!pos) return;
  const scrollY = (pos.y / 100) * boardArea.scrollHeight - boardArea.clientHeight / 2;
  boardArea.scrollTo({ top: Math.max(0, scrollY), behavior: 'smooth' });
}
