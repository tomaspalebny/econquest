/* ============================================================
   ECONQUEST v4 — Modal System
   ============================================================ */

import {
  events, quizzes, investments, chances, restTiles, tileTypes, checkpoints
} from './game-data.js';
import { gameState, nextTurn, showQuickMessage, applyCoinDelta } from './game-engine.js';
import { playSound } from './audio.js';
import { moveToken, scrollToPlayer, updateTileStates, renderHUD } from './board-renderer.js';
import { checkChapter, getTileMessage, getStreakMessage, getLowCoinsWarning } from './story.js';

let usedEvents = new Set();
let usedQuizzes = new Set();
let usedInvestments = new Set();
let usedChances = new Set();
let usedRest = new Set();
let modalResolve = null;

export function resetModalHistory() {
  usedEvents.clear();
  usedQuizzes.clear();
  usedInvestments.clear();
  usedChances.clear();
  usedRest.clear();
}

function getUnused(array, usedSet, predicate = null) {
  const pool = predicate ? array.map((item, idx) => ({ item, idx })).filter(x => predicate(x.item)) : array.map((item, idx) => ({ item, idx }));
  const source = pool.length > 0 ? pool : array.map((item, idx) => ({ item, idx }));
  const unused = source.filter(x => !usedSet.has(x.idx));
  if (unused.length === 0) {
    source.forEach(x => usedSet.delete(x.idx));
    return getUnused(array, usedSet, predicate);
  }
  const pick = unused[Math.floor(Math.random() * unused.length)];
  usedSet.add(pick.idx);
  return pick.item;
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

/** Add a Continue button inside modal-body and resolve on click. */
function attachContinueButton(containerSelector = '.modal-body', label = 'Pokračovat →') {
  const body = document.querySelector(`#modal-card ${containerSelector}`);
  if (!body) {
    setTimeout(closeModal, 1200);
    return;
  }
  const existing = body.querySelector('.btn-continue');
  if (existing) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-continue';
  btn.textContent = label;
  btn.addEventListener('click', closeModal, { once: true });
  body.appendChild(btn);
  btn.focus();
}

export async function handleTile(player, tileIndex) {
  const type = tileTypes[tileIndex];
  const checkpoint = checkpoints[tileIndex];
  if (checkpoint) {
    await showCheckpoint(player, checkpoint, tileIndex);
    await checkChapter(tileIndex);
  }

  switch (type) {
    case 'finish': {
      player.finished = true;
      player.rank = gameState.players.filter(p => p.finished).length;
      const bonus = player.rank === 1 ? 5 : player.rank === 2 ? 3 : player.rank === 3 ? 1 : 0;
      if (bonus > 0) {
        applyCoinDelta(player, bonus, 'finish_bonus', tileIndex);
      }
      const done = showModal(`
        <div class="modal-body">
          <span class="modal-badge checkpoint">🎓 Cíl!</span>
          <div class="modal-title">${player.name} dorazil na ECON MUNI!</div>
          <div class="modal-desc">Umístění v cíli: <strong>${player.rank}. místo</strong>${bonus > 0 ? ` — získáváš cílový bonus <strong>+${bonus} 🪙</strong>!` : '.'}</div>
          <button type="button" class="btn-continue" id="finish-continue">Dokončit →</button>
        </div>
      `);
      document.getElementById('finish-continue')?.addEventListener('click', closeModal, { once: true });
      await done;
      break;
    }
    case 'event':
      await showEventModal(player, tileIndex);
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
      await showQuizModal(player, tileIndex);
      break;
    case 'invest':
      await showInvestModal(player, tileIndex);
      break;
    case 'chance':
      await showChanceModal(player, tileIndex);
      break;
    case 'rest':
      await showRestModal(player, tileIndex);
      break;
    default:
      break;
  }

  const lowWarn = getLowCoinsWarning(player.coins);
  if (lowWarn && !player.finished) {
    showQuickMessage(lowWarn);
  } else if (!player.finished) {
    const tileMsg = getTileMessage(type);
    if (tileMsg) showQuickMessage(tileMsg);
  }

  nextTurn();
}

function badge(type) {
  const map = {
    event: 'Událost',
    quiz: 'Kvíz',
    invest: 'Investice',
    chance: 'Šance',
    rest: 'Pauza',
    checkpoint: 'Checkpoint',
    shop: 'Výbava'
  };
  return map[type] || type;
}

function modePredicate(player) {
  return (item) => {
    if (player.mode === 'employee') return item.mode === 'employee';
    return !item.mode || item.mode === 'both' || item.mode === player.mode;
  };
}

export async function showEventModal(player, tileIndex) {
  const ev = getUnused(events, usedEvents, modePredicate(player));
  const imgHtml = ev.image ? `<img class="modal-image" src="${ev.image}" alt="${ev.title}">` : '';
  const html = `
    ${imgHtml}
    <div class="modal-body">
      <span class="modal-badge event">${badge('event')}</span>
      <div class="modal-title">${ev.title}</div>
      <div class="modal-desc">${ev.desc}</div>
      <div class="modal-choices" id="event-choices">${ev.choices.map((c, i) => `<button type="button" class="btn-choice" data-idx="${i}">${c.text}</button>`).join('')}</div>
      <div class="modal-feedback" id="event-feedback"></div>
    </div>`;
  const done = showModal(html);
  const container = document.getElementById('event-choices');
  if (!container) return;
  container.querySelectorAll('.btn-choice').forEach((btn, i) => {
    btn.addEventListener('click', () => handleEventChoice(player, ev.choices[i], tileIndex, 'event-feedback'));
  });
  await done;
}

function handleEventChoice(player, choice, tileIndex, feedbackId) {
  const feedback = document.getElementById(feedbackId);
  let coins = choice.coins || 0;
  let msg = choice.feedback || '';
  if (choice.random) {
    const win = Math.random() < choice.random.prob;
    coins = win ? choice.random.win : choice.random.lose;
    msg = win
      ? (choice.random.winMsg || 'Vyšlo to! Štěstí stálo při tobě.')
      : (choice.random.loseMsg || 'Au. Trh se otočil proti tobě.');
  }

  const { actualDelta, shielded } = applyCoinDelta(player, coins, 'event', tileIndex);
  if (feedback) {
    const deltaText = shielded ? '🛡️ 0 🪙 (štít)' : `${actualDelta > 0 ? '+' + actualDelta : actualDelta} 🪙`;
    feedback.textContent = `${msg} (${deltaText})`;
    feedback.className = `modal-feedback ${actualDelta >= 0 ? 'positive' : 'negative'} show`;
  }
  playSound(actualDelta >= 0 ? 'coin' : 'loss');
  if (choice.skipTurn) player.skipTurn = true;

  document.querySelectorAll('#event-choices .btn-choice').forEach(b => { b.disabled = true; });
  attachContinueButton();
}

export async function showQuizModal(player, tileIndex) {
  const quiz = getUnused(quizzes, usedQuizzes, modePredicate(player));
  const can5050 = player.coins >= 2;
  const canSwap = player.coins >= 3;
  const html = `
    <div class="modal-body">
      <span class="modal-badge quiz">${badge('quiz')}</span>
      <div class="modal-title">${quiz.q}</div>
      <div class="quiz-difficulty">Obtížnost: ${'⭐'.repeat(quiz.diff)} • Odměna: +${quiz.reward} 🪙</div>
      <div class="quiz-lifelines" id="quiz-lifelines">
        <button type="button" class="btn-lifeline" id="btn-5050" ${can5050 ? '' : 'disabled'}>💡 50/50 (2 🪙)</button>
        <button type="button" class="btn-lifeline" id="btn-swap-q" ${canSwap ? '' : 'disabled'}>🔄 Jiná otázka (3 🪙)</button>
      </div>
      <div class="quiz-options" id="quiz-options">${quiz.opts.map((opt, i) => `<button type="button" class="btn-choice" data-idx="${i}">${opt}</button>`).join('')}</div>
      <div class="modal-feedback" id="quiz-feedback"></div>
    </div>`;
  const done = showModal(html);

  const container = document.getElementById('quiz-options');
  if (!container) return;

  let answered = false;
  container.querySelectorAll('.btn-choice').forEach((btn, i) => {
    btn.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      handleQuizAnswer(player, quiz, i, tileIndex);
    });
  });

  document.getElementById('btn-5050')?.addEventListener('click', (e) => {
    if (answered || player.coins < 2) return;
    e.currentTarget.disabled = true;
    applyCoinDelta(player, -2, 'lifeline_5050', tileIndex);
    playSound('coin');
    const wrongIndices = quiz.opts.map((_, i) => i).filter(i => i !== quiz.correct);
    // Shuffle and hide 2 wrong options
    wrongIndices.sort(() => Math.random() - 0.5).slice(0, 2).forEach(idx => {
      const b = container.querySelector(`.btn-choice[data-idx="${idx}"]`);
      if (b) {
        b.disabled = true;
        b.classList.add('eliminated');
      }
    });
  });

  document.getElementById('btn-swap-q')?.addEventListener('click', async () => {
    if (answered || player.coins < 3) return;
    answered = true;
    applyCoinDelta(player, -3, 'lifeline_swap', tileIndex);
    closeModal();
    await showQuizModal(player, tileIndex);
  });

  await done;
}

function handleQuizAnswer(player, quiz, selected, tileIndex) {
  const correct = selected === quiz.correct;
  const feedback = document.getElementById('quiz-feedback');
  document.querySelectorAll('#quiz-lifelines .btn-lifeline').forEach(b => { b.disabled = true; });
  document.querySelectorAll('#quiz-options .btn-choice').forEach((b, i) => {
    b.disabled = true;
    if (i === quiz.correct) b.classList.add('correct');
    else if (i === selected) b.classList.add('wrong');
  });

  player.totalQuizzes = (player.totalQuizzes || 0) + 1;

  if (correct) {
    player.correctAnswers = (player.correctAnswers || 0) + 1;
    player.streak = (player.streak || 0) + 1;
    player.maxStreak = Math.max(player.maxStreak || 0, player.streak);

    applyCoinDelta(player, quiz.reward, 'quiz_answer', tileIndex, true);

    let bonusNote = '';
    if (player.streak > 0 && player.streak % 3 === 0) {
      applyCoinDelta(player, 2, 'streak_bonus', tileIndex);
      bonusNote = ` 🔥 Série ${player.streak}× (+2 🪙 bonus!)`;
    }
    const streakMsg = getStreakMessage(player.streak);
    if (streakMsg) showQuickMessage(streakMsg);

    if (feedback) {
      feedback.textContent = `Správně! ${quiz.explain} (+${quiz.reward} 🪙)${bonusNote}`;
      feedback.className = 'modal-feedback positive show';
    }
    playSound('correct');
  } else {
    player.streak = 0;
    applyCoinDelta(player, 0, 'quiz_answer', tileIndex, false);
    if (feedback) {
      feedback.textContent = `Těsně vedle. ${quiz.explain}`;
      feedback.className = 'modal-feedback negative show';
    }
    playSound('wrong');
  }
  attachContinueButton();
}

export async function showInvestModal(player, tileIndex) {
  const inv = getUnused(investments, usedInvestments);
  const imgHtml = inv.image ? `<img class="modal-image" src="${inv.image}" alt="${inv.title}">` : '';
  const html = `
    ${imgHtml}
    <div class="modal-body">
      <span class="modal-badge invest">${badge('invest')}</span>
      <div class="modal-title">${inv.title}</div>
      <div class="modal-desc">${inv.desc}</div>
      <div class="modal-choices" id="invest-choices">${inv.choices.map((c, i) => `<button type="button" class="btn-choice" data-idx="${i}">${c.text}</button>`).join('')}</div>
      <div class="modal-feedback" id="invest-feedback"></div>
    </div>`;
  const done = showModal(html);

  const container = document.getElementById('invest-choices');
  if (!container) return;
  container.querySelectorAll('.btn-choice').forEach((btn, i) => {
    btn.addEventListener('click', () => handleInvestChoice(player, inv.choices[i], tileIndex));
  });
  await done;
}

function handleInvestChoice(player, choice, tileIndex) {
  const feedback = document.getElementById('invest-feedback');
  let coins = choice.coins || 0;
  let msg = choice.feedback || '';
  if (choice.random) {
    const win = Math.random() < choice.random.prob;
    coins = win ? choice.random.win : choice.random.lose;
    msg = win ? (choice.random.winMsg || 'Investice vystřelila nahoru!') : (choice.random.loseMsg || 'Bublina splaskla. Další zkušenost do portfolia.');
  }
  const { actualDelta, shielded } = applyCoinDelta(player, coins, 'invest', tileIndex);
  if (feedback) {
    const deltaText = shielded ? '🛡️ 0 🪙 (štít)' : `${actualDelta > 0 ? '+' + actualDelta : actualDelta} 🪙`;
    feedback.textContent = `${msg} (${deltaText})`;
    feedback.className = `modal-feedback ${actualDelta >= 0 ? 'positive' : 'negative'} show`;
  }
  playSound(actualDelta >= 0 ? 'coin' : 'loss');
  if (choice.skipTurn) player.skipTurn = true;
  document.querySelectorAll('#invest-choices .btn-choice').forEach(b => { b.disabled = true; });
  attachContinueButton();
}

export async function showChanceModal(player, tileIndex) {
  const ch = getUnused(chances, usedChances, modePredicate(player));
  let coins = ch.coins || 0;
  if (ch.random) {
    const win = Math.random() < ch.random.prob;
    coins = win ? ch.random.win : ch.random.lose;
  }
  const { actualDelta, shielded } = applyCoinDelta(player, coins, 'chance', tileIndex);
  const deltaText = shielded ? '🛡️ 0 🪙 (štít)' : `${actualDelta > 0 ? '+' + actualDelta : actualDelta} 🪙`;

  const html = `
    <div class="modal-body">
      <span class="modal-badge chance">${badge('chance')}</span>
      <div class="modal-title">${ch.title}</div>
      <div class="modal-desc">${ch.desc}</div>
      <div class="modal-feedback ${actualDelta >= 0 ? 'positive' : 'negative'} show">${ch.feedback || ''} (${deltaText})</div>
      <button type="button" class="btn-continue" id="chance-continue">Pokračovat →</button>
    </div>`;
  const done = showModal(html);
  playSound(actualDelta >= 0 ? 'coin' : 'loss');
  document.getElementById('chance-continue')?.addEventListener('click', closeModal, { once: true });
  await done;
}

export async function showRestModal(player, tileIndex) {
  const rest = getUnused(restTiles, usedRest, modePredicate(player));
  applyCoinDelta(player, 1, 'rest', tileIndex);
  const html = `
    <div class="modal-body">
      <span class="modal-badge rest">${badge('rest')}</span>
      <div class="modal-title">${rest.title}</div>
      <div class="modal-desc">${rest.desc}</div>
      <div class="modal-feedback positive show">+1 🪙 za zasloužený oddych</div>
      <button type="button" class="btn-continue" id="rest-continue">Pokračovat →</button>
    </div>`;
  const done = showModal(html);
  playSound('coin');
  document.getElementById('rest-continue')?.addEventListener('click', closeModal, { once: true });
  await done;
}

export async function showBoostModal(player) {
  const html = `
    <div class="modal-body">
      <span class="modal-badge event">Zelená vlna ⚡</span>
      <div class="modal-title">Šalina má přednost!</div>
      <div class="modal-desc">Chytil jsi ideální přestup a posouváš se o 3 pole dopředu.</div>
      <div class="modal-feedback positive show">+3 pole dopředu</div>
      <button type="button" class="btn-continue" id="boost-continue">Pokračovat →</button>
    </div>`;
  const done = showModal(html);
  await moveBy(player, 3);
  document.getElementById('boost-continue')?.addEventListener('click', closeModal, { once: true });
  await done;
}

export async function showSetbackModal(player) {
  const html = `
    <div class="modal-body">
      <span class="modal-badge event">Výluka 🛑</span>
      <div class="modal-title">Rozkopaná ulice v Brně!</div>
      <div class="modal-desc">Objížďka tě vrací o 3 pole zpátky. Klasika.</div>
      <div class="modal-feedback negative show">-3 pole zpět</div>
      <button type="button" class="btn-continue" id="setback-continue">Pokračovat →</button>
    </div>`;
  const done = showModal(html);
  await moveBy(player, -3);
  document.getElementById('setback-continue')?.addEventListener('click', closeModal, { once: true });
  await done;
}

export async function showDoubleModal(player) {
  player.doubleNext = true;
  renderHUD();
  const html = `
    <div class="modal-body">
      <span class="modal-badge event">Dvojnásobek ✖️2</span>
      <div class="modal-title">Efekt pákového efektu!</div>
      <div class="modal-desc">Tvůj příští hod kostkou se znásobí dvěma.</div>
      <div class="modal-feedback positive show">Příští hod ×2</div>
      <button type="button" class="btn-continue" id="double-continue">Super →</button>
    </div>`;
  const done = showModal(html);
  document.getElementById('double-continue')?.addEventListener('click', closeModal, { once: true });
  await done;
}

async function moveBy(player, steps) {
  const target = Math.min(Math.max(player.tile + steps, 0), gameState.tiles.length - 1);
  const increment = steps > 0 ? 1 : -1;
  let i = player.tile;
  while (i !== target) {
    i += increment;
    moveToken(player, i, 220);
    player.visited.add(i);
    await new Promise(r => setTimeout(r, 200));
  }
  player.tile = target;
  updateTileStates();
  renderHUD();
  scrollToPlayer(player);
}

export async function showCheckpoint(player, cp, tileIndex) {
  const overlay = document.getElementById('checkpoint-overlay');
  const card = document.getElementById('checkpoint-card');
  const body = card?.querySelector('.checkpoint-card-body');
  const img = card?.querySelector('img');
  if (!card || !body) return;

  if (img) {
    img.src = cp.image || './images/loc-econ-muni.jpg';
    img.style.display = 'block';
  }

  const tipText = (player.mode === 'employee' && cp.tip_employee)
    ? cp.tip_employee
    : (player.mode === 'student' && cp.tip_student ? cp.tip_student : cp.tip);
  const tipHtml = tipText ? `<div class="checkpoint-tip">🎓 ${tipText}</div>` : '';

  applyCoinDelta(player, 1, 'checkpoint', tileIndex);

  body.innerHTML = `
    <div class="checkpoint-card-name">📍 ${cp.name} <span class="cp-bonus">+1 🪙</span></div>
    <div class="checkpoint-card-desc">${cp.desc}</div>
    ${tipHtml}
    <button type="button" class="btn-continue" id="checkpoint-continue">Pokračovat →</button>
  `;
  if (overlay) overlay.classList.add('show');
  card.classList.add('show');
  playSound('coin');
  await new Promise(resolve => {
    document.getElementById('checkpoint-continue')?.addEventListener('click', () => {
      closeCheckpoint();
      resolve();
    }, { once: true });
  });
}

export function closeCheckpoint() {
  document.getElementById('checkpoint-overlay')?.classList.remove('show');
  document.getElementById('checkpoint-card')?.classList.remove('show');
}

export async function openShopModal(player) {
  const canBoost = player.coins >= 4 && player.diceBoost === 0;
  const canShield = player.coins >= 5 && !player.shield;
  const html = `
    <div class="modal-body">
      <span class="modal-badge shop">${badge('shop')}</span>
      <div class="modal-title">🎒 Ekonomický batůžek</div>
      <div class="modal-desc">Máš <strong>${player.coins} 🪙</strong>. Vylepši si tah před hodem kostkou!</div>
      <div class="modal-choices" id="shop-choices">
        <button type="button" class="btn-choice" id="buy-boost" ${canBoost ? '' : 'disabled'}>
          🚀 <strong>Šalina Express (4 🪙)</strong> — Přičte +2 k příštímu hodu ${player.diceBoost > 0 ? '(už máš aktivní)' : ''}
        </button>
        <button type="button" class="btn-choice" id="buy-shield" ${canShield ? '' : 'disabled'}>
          🛡️ <strong>Protiinflační štít (5 🪙)</strong> — Zruší příští ztrátu mincí ${player.shield ? '(už máš aktivní)' : ''}
        </button>
      </div>
      <button type="button" class="btn-continue" id="shop-close">Zavřít</button>
    </div>`;
  const done = showModal(html);

  document.getElementById('buy-boost')?.addEventListener('click', () => {
    if (player.coins < 4 || player.diceBoost > 0) return;
    player.diceBoost = 2;
    applyCoinDelta(player, -4, 'shop_buy', player.tile);
    playSound('coin');
    showQuickMessage('🚀 Šalina Express připravena! (+2 k příštímu hodu)');
    closeModal();
  }, { once: true });

  document.getElementById('buy-shield')?.addEventListener('click', () => {
    if (player.coins < 5 || player.shield) return;
    player.shield = true;
    applyCoinDelta(player, -5, 'shop_buy', player.tile);
    playSound('coin');
    showQuickMessage('🛡️ Protiinflační štít aktivován!');
    closeModal();
  }, { once: true });

  document.getElementById('shop-close')?.addEventListener('click', closeModal, { once: true });
  await done;
}

export async function openConfirmModal(title, desc) {
  const html = `
    <div class="modal-body">
      <div class="modal-title">${title}</div>
      <div class="modal-desc">${desc}</div>
      <div class="modal-choices" style="flex-direction:row;gap:10px;">
        <button type="button" class="btn-choice" id="confirm-no" style="flex:1;text-align:center;">Zůstat ve hře</button>
        <button type="button" class="btn-continue" id="confirm-yes" style="flex:1;margin-top:0;">Ano, odejít</button>
      </div>
    </div>`;
  const overlay = document.getElementById('modal-overlay');
  const card = document.getElementById('modal-card');
  if (!overlay || !card) return true;
  card.innerHTML = html;
  overlay.classList.add('show');
  return new Promise(resolve => {
    document.getElementById('confirm-yes')?.addEventListener('click', () => {
      overlay.classList.remove('show');
      resolve(true);
    }, { once: true });
    document.getElementById('confirm-no')?.addEventListener('click', () => {
      overlay.classList.remove('show');
      resolve(false);
    }, { once: true });
  });
}
