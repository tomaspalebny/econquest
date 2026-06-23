/* ============================================================
   ECONQUEST v4 — Modal System
   ============================================================ */

import {
  events, quizzes, investments, chances, restTiles, tileTypes, checkpoints, AVATARS
} from './game-data.js';
import { gameState, nextTurn, showQuickMessage } from './game-engine.js';
import { playSound } from './audio.js';
import { moveToken, scrollToPlayer, updateTileStates, renderHUD } from './board-renderer.js';
import { checkChapter, getTileMessage } from './story.js';

let usedEvents = new Set();
let usedQuizzes = new Set();
let usedInvestments = new Set();
let usedChances = new Set();
let usedRest = new Set();
let modalResolve = null;

function getUnused(array, usedSet) {
  if (usedSet.size >= array.length) usedSet.clear();
  let idx;
  do { idx = Math.floor(Math.random() * array.length); } while (usedSet.has(idx));
  usedSet.add(idx);
  return array[idx];
}

/** Display modal content and return a promise that resolves when closeModal() is called. */
function showModal(contentHtml) {
  const overlay = document.getElementById('modal-overlay');
  const card = document.getElementById('modal-card');
  if (!overlay || !card) return Promise.resolve();
  card.innerHTML = contentHtml;
  overlay.classList.add('show');
  return new Promise(resolve => { modalResolve = resolve; });
}

export function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.classList.remove('show');
  if (modalResolve) { modalResolve(); modalResolve = null; }
}

export async function handleTile(player, tileIndex) {
  const type = tileTypes[tileIndex];
  const checkpoint = checkpoints[tileIndex];
  if (checkpoint) {
    await showCheckpoint(checkpoint);
    // Check if this checkpoint triggers a new story chapter
    await checkChapter(tileIndex);
  }

  // Show narrative tile message AFTER the tile modal closes (not before)
  // to avoid visual overlap with quiz/event modals.
  switch (type) {
    case 'finish':
      showQuickMessage('🎓 Cíl!');
      player.finished = true;
      player.rank = gameState.players.filter(p => p.finished).length;
      break;
    case 'event':
      await showEventModal(player);
      break;
    case 'boost':
      await showBoostModal(player);
      break;
    case 'setback':
      await showSetbackModal(player);
      break;
    case 'double':
      await showDoubleModal(player);
      break;
    case 'quiz':
      await showQuizModal(player);
      break;
    case 'invest':
      await showInvestModal(player);
      break;
    case 'chance':
      await showChanceModal(player);
      break;
    case 'rest':
      await showRestModal(player);
      break;
    default:
      break;
  }
  // Show narrative tile message after modal closes
  const tileMsg = getTileMessage(type);
  if (tileMsg) showQuickMessage(tileMsg);

  nextTurn();
}

function badge(type) {
  const map = {event:'Událost',quiz:'Kvíz',invest:'Investice',chance:'Šance',rest:'Odpočinek',checkpoint:'Checkpoint'};
  return map[type] || type;
}

export async function showEventModal(player) {
  const ev = getUnused(events, usedEvents);
  const html = `
    <img class="modal-image" src="${ev.image || './images/event-generic.jpg'}" alt="">
    <div class="modal-body">
      <span class="modal-badge event">${badge('event')}</span>
      <div class="modal-title">${ev.title}</div>
      <div class="modal-desc">${ev.desc}</div>
      <div class="modal-choices" id="event-choices">${ev.choices.map((c, i) => `<button class="btn-choice" data-idx="${i}">${c.text}</button>`).join('')}</div>
      <div class="modal-feedback" id="event-feedback"></div>
    </div>`;
  const done = showModal(html);
  const container = document.getElementById('event-choices');
  if (!container) return;
  container.querySelectorAll('.btn-choice').forEach((btn, i) => {
    btn.addEventListener('click', () => handleEventChoice(player, ev.choices[i], 'event-feedback'));
  });
  await done;
}

function handleEventChoice(player, choice, feedbackId) {
  const feedback = document.getElementById(feedbackId);
  let coins = choice.coins || 0;
  let msg = choice.feedback;
  if (choice.random) {
    const win = Math.random() < choice.random.prob;
    coins = win ? choice.random.win : choice.random.lose;
    msg = win ? 'Štěstí ti přálo!' : 'Smůla, investice se nevyplatila.';
  }
  player.coins += coins;
  if (feedback) {
    feedback.textContent = `${msg} ${coins > 0 ? '+' + coins : coins}🪙`;
    feedback.className = `modal-feedback ${coins >= 0 ? 'positive' : 'negative'}`;
    feedback.classList.add('show');
  }
  playSound(coins >= 0 ? 'coin' : 'loss');
  renderHUD();
  if (choice.skipTurn) player.skipTurn = true;

  document.querySelectorAll('#event-choices .btn-choice').forEach(b => b.disabled = true);
  setTimeout(closeModal, 1200);
}

export async function showQuizModal(player) {
  const quiz = getUnused(quizzes, usedQuizzes);
  const html = `
    <div class="modal-body">
      <span class="modal-badge quiz">${badge('quiz')}</span>
      <div class="modal-title">${quiz.q}</div>
      <div class="quiz-difficulty">Obtížnost: ${'⭐'.repeat(quiz.diff)}</div>
      <div class="quiz-options" id="quiz-options">${quiz.opts.map((opt, i) => `<button class="btn-choice" data-idx="${i}">${opt}</button>`).join('')}</div>
      <div class="modal-feedback" id="quiz-feedback"></div>
    </div>`;
  const done = showModal(html);
  const container = document.getElementById('quiz-options');
  if (!container) return;
  container.querySelectorAll('.btn-choice').forEach((btn, i) => {
    btn.addEventListener('click', () => handleQuizAnswer(player, quiz, i));
  });
  await done;
}

function handleQuizAnswer(player, quiz, selected) {
  const correct = selected === quiz.correct;
  const feedback = document.getElementById('quiz-feedback');
  document.querySelectorAll('#quiz-options .btn-choice').forEach((b, i) => {
    b.disabled = true;
    if (i === quiz.correct) b.classList.add('correct');
    else if (i === selected) b.classList.add('wrong');
  });
  if (correct) {
    player.coins += quiz.reward;
    if (feedback) { feedback.textContent = `Správně! ${quiz.explain} +${quiz.reward}🪙`; feedback.className = 'modal-feedback positive'; }
    playSound('correct');
  } else {
    if (feedback) { feedback.textContent = `Špatně. ${quiz.explain}`; feedback.className = 'modal-feedback negative'; }
    playSound('wrong');
  }
  renderHUD();
  setTimeout(closeModal, 1800);
}

export async function showInvestModal(player) {
  const inv = getUnused(investments, usedInvestments);
  const html = `
    <img class="modal-image" src="${inv.image || './images/invest-generic.jpg'}" alt="">
    <div class="modal-body">
      <span class="modal-badge invest">${badge('invest')}</span>
      <div class="modal-title">${inv.title}</div>
      <div class="modal-desc">${inv.desc}</div>
      <div class="modal-choices" id="invest-choices">${inv.choices.map((c, i) => `<button class="btn-choice" data-idx="${i}">${c.text}</button>`).join('')}</div>
      <div class="modal-feedback" id="invest-feedback"></div>
    </div>`;
  const done = showModal(html);

  const container = document.getElementById('invest-choices');
  if (!container) return;
  container.querySelectorAll('.btn-choice').forEach((btn, i) => {
    btn.addEventListener('click', () => handleInvestChoice(player, inv.choices[i]));
  });
  await done;
}

function handleInvestChoice(player, choice) {
  const feedback = document.getElementById('invest-feedback');
  let coins = choice.coins || 0;
  let msg = choice.feedback;
  if (choice.random) {
    const win = Math.random() < choice.random.prob;
    coins = win ? choice.random.win : choice.random.lose;
    msg = win ? 'Investice se vyplatila!' : 'Investice zkrachovala.';
  }
  player.coins += coins;
  if (feedback) { feedback.textContent = `${msg} ${coins > 0 ? '+' + coins : coins}🪙`; feedback.className = `modal-feedback ${coins >= 0 ? 'positive' : 'negative'}`; }
  playSound(coins >= 0 ? 'coin' : 'loss');
  renderHUD();
  if (choice.skipTurn) player.skipTurn = true;
  document.querySelectorAll('#invest-choices .btn-choice').forEach(b => b.disabled = true);
  setTimeout(closeModal, 1200);
}

export async function showChanceModal(player) {
  const ch = getUnused(chances, usedChances);
  const html = `
    <div class="modal-body">
      <span class="modal-badge chance">${badge('chance')}</span>
      <div class="modal-title">${ch.title}</div>
      <div class="modal-desc">${ch.desc}</div>
      <div class="modal-feedback show" id="chance-feedback"></div>
    </div>`;
  const done = showModal(html);

  let coins = ch.coins || 0;
  if (ch.random) {
    const win = Math.random() < ch.random.prob;
    coins = win ? ch.random.win : ch.random.lose;
  }
  player.coins += coins;
  const feedback = document.getElementById('chance-feedback');
  if (feedback) { feedback.textContent = `${ch.feedback || ''} ${coins > 0 ? '+' + coins : coins}🪙`; feedback.className = `modal-feedback ${coins >= 0 ? 'positive' : 'negative'}`; }
  playSound(coins >= 0 ? 'coin' : 'loss');
  renderHUD();
  setTimeout(closeModal, 1500);
  await done;
}

export async function showRestModal(player) {
  const rest = getUnused(restTiles, usedRest);
  const html = `
    <div class="modal-body">
      <span class="modal-badge rest">${badge('rest')}</span>
      <div class="modal-title">${rest.title}</div>
      <div class="modal-desc">${rest.desc}</div>
      <div class="modal-feedback positive show">+1🪙</div>
    </div>`;
  const done = showModal(html);
  player.coins += 1;
  playSound('coin');
  renderHUD();
  setTimeout(closeModal, 1500);
  await done;
}

export async function showBoostModal(player) {
  const html = `
    <div class="modal-body">
      <span class="modal-badge event">Boost</span>
      <div class="modal-title">Turbo pole ⚡</div>
      <div class="modal-desc">Posuneš se o 3 pole dopředu zdarma!</div>
      <div class="modal-feedback positive show">+3 pole</div>
    </div>`;
  const done = showModal(html);
  await moveBy(player, 3);
  setTimeout(closeModal, 800);
  await done;
}

export async function showSetbackModal(player) {
  const html = `
    <div class="modal-body">
      <span class="modal-badge event">Setback</span>
      <div class="modal-title">Nárazník 🛑</div>
      <div class="modal-desc">Vracíš se o 3 pole zpátky. Smůla!</div>
      <div class="modal-feedback negative show">-3 pole</div>
    </div>`;
  const done = showModal(html);
  await moveBy(player, -3);
  setTimeout(closeModal, 800);
  await done;
}

export async function showDoubleModal(player) {
  const html = `
    <div class="modal-body">
      <span class="modal-badge event">Double</span>
      <div class="modal-title">Dvojnásobek ✖️2️⃣</div>
      <div class="modal-desc">Příští hod bude znásoben dvěma!</div>
      <div class="modal-feedback positive show">Příští hod ×2</div>
    </div>`;
  const done = showModal(html);
  player.doubleNext = true;
  setTimeout(closeModal, 1200);
  await done;
}

async function moveBy(player, steps) {
  const target = Math.min(Math.max(player.tile + steps, 0), gameState.tiles.length - 1);
  const increment = steps > 0 ? 1 : -1;
  let i = player.tile;
  while (i !== target) {
    i += increment;
    moveToken(player, i, 250);
    player.visited.add(i);
    await new Promise(r => setTimeout(r, 220));
  }
  player.tile = target;
  updateTileStates();
  renderHUD();
  scrollToPlayer(player);
}

export async function showCheckpoint(cp) {
  const overlay = document.getElementById('checkpoint-overlay');
  const card = document.getElementById('checkpoint-card');
  const body = card?.querySelector('.checkpoint-card-body');
  const img = card?.querySelector('img');
  if (!card || !body) return;
  if (img) img.src = cp.image || './images/checkpoint-generic.jpg';
  body.innerHTML = `
    <div class="checkpoint-card-name">${cp.name}</div>
    <div class="checkpoint-card-desc">${cp.desc}</div>
    <button class="btn-continue" id="checkpoint-continue">Pokračovat</button>
  `;
  if (overlay) overlay.classList.add('show');
  card.classList.add('show');
  playSound('coin');
  await new Promise(resolve => {
    document.getElementById('checkpoint-continue')?.addEventListener('click', () => {
      closeCheckpoint();
      resolve();
    }, {once: true});
  });
}

export function closeCheckpoint() {
  document.getElementById('checkpoint-overlay')?.classList.remove('show');
  document.getElementById('checkpoint-card')?.classList.remove('show');
}
