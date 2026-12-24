/* ============================================================
   ECONQUEST v5 — Karty: události, investice, šance, pauzy, pohyb
   ============================================================ */

import { events, investments, chances, restTiles, rules } from './game-data.js';
import { gameState, applyCoinDelta, showQuickMessage } from './game-engine.js';
import { playSound } from './audio.js';
import { moveToken, scrollToPlayer, updateTileStates, renderHUD } from './board-renderer.js';
import { showModal, attachContinueButton, infoModal, setFeedback, disableAll, badge } from './modal-core.js';
import { resolveOutcome, expectedValue, formatDelta, fmtNum, sleep, escapeHtml } from './util.js';
import { addConcept, recordRisk } from './learning.js';

const usedSets = new Map();
export function resetCardHistory() { usedSets.clear(); }

function modePredicate(player) {
  return (item) => {
    if (player.mode === 'employee') return item.mode === 'employee';
    return !item.mode || item.mode === 'both' || item.mode === player.mode;
  };
}

function pickUnused(name, array, predicate) {
  const used = usedSets.get(name) || new Set();
  usedSets.set(name, used);
  let pool = predicate ? array.filter(predicate) : array;
  if (!pool.length) pool = array;
  let fresh = pool.filter(x => !used.has(x.id));
  if (!fresh.length) { pool.forEach(x => used.delete(x.id)); fresh = pool; }
  const pick = fresh[Math.floor(Math.random() * fresh.length)];
  used.add(pick.id);
  return pick;
}

const img = (item) => item.image
  ? `<img class="modal-image" src="${item.image}" alt="" loading="lazy">` : '';

/* ---------------------------------------------------------------- události */

export async function showEventModal(player, tileIndex) {
  const ev = pickUnused('events', events, modePredicate(player));
  const done = showModal(`
    ${img(ev)}
    <div class="modal-body">
      ${badge('event')}
      ${ev.concept ? `<span class="concept-tag">${escapeHtml(ev.concept)}</span>` : ''}
      <div class="modal-title">${ev.title}</div>
      <div class="modal-desc">${ev.desc}</div>
      <div class="modal-choices" id="card-choices">${ev.choices.map((c, i) =>
        `<button type="button" class="btn-choice" data-idx="${i}">${c.text}</button>`).join('')}</div>
      <div class="modal-feedback" id="card-feedback"></div>
      <div class="modal-lesson" id="card-lesson" hidden></div>
    </div>`);
  bindChoices(ev.choices, (choice) => {
    const out = resolveOutcome(choice, { winMsg: 'Vyšlo to! Štěstí stálo při tobě.', loseMsg: 'Au. Trh se otočil proti tobě.' });
    const { actualDelta, shielded } = applyCoinDelta(player, out.coins, 'event', tileIndex);
    setFeedback(document.getElementById('card-feedback'), `${out.msg} (${formatDelta(actualDelta, shielded)})`, actualDelta >= 0);
    showLesson(ev.concept, ev.lesson);
    if (ev.concept) addConcept(player, ev.concept, ev.lesson);
    playSound(actualDelta >= 0 ? 'coin' : 'loss');
    if (choice.skipTurn) player.skipTurn = true;
  });
  await done;
}

function showLesson(concept, lesson) {
  const el = document.getElementById('card-lesson');
  if (!el || !lesson) return;
  el.innerHTML = `<strong>💡 ${escapeHtml(concept || 'Ekonomie')}:</strong> ${escapeHtml(lesson)}`;
  el.hidden = false;
}

function bindChoices(choices, onPick) {
  document.querySelectorAll('#card-choices .btn-choice').forEach((btn) => {
    btn.addEventListener('click', () => {
      disableAll('#card-choices .btn-choice');
      btn.classList.add('picked');
      onPick(choices[Number(btn.dataset.idx)], Number(btn.dataset.idx));
      attachContinueButton();
    }, { once: true });
  });
}

/* ---------------------------------------------------------------- investice */

function oddsLabel(c) {
  if (!c.random) return `jistě ${formatDelta(c.coins || 0)}`;
  const p = Math.round(c.random.prob * 100);
  return `${p} %: ${formatDelta(c.random.win)} • ${100 - p} %: ${formatDelta(c.random.lose)}`;
}

export async function showInvestModal(player, tileIndex) {
  const inv = pickUnused('investments', investments, modePredicate(player));
  const showOdds = player.mode !== 'employee';
  const done = showModal(`
    ${img(inv)}
    <div class="modal-body">
      ${badge('invest')}<span class="concept-tag">Očekávaná hodnota a riziko</span>
      <div class="modal-title">${inv.title}</div>
      <div class="modal-desc">${inv.desc}</div>
      <div class="modal-choices" id="card-choices">${inv.choices.map((c, i) =>
        `<button type="button" class="btn-choice" data-idx="${i}">${c.text}${showOdds ? `<small class="odds">${oddsLabel(c)}</small>` : ''}</button>`).join('')}</div>
      <div class="modal-feedback" id="card-feedback"></div>
      <div class="modal-lesson" id="card-lesson" hidden></div>
    </div>`);
  bindChoices(inv.choices, (choice) => {
    const out = resolveOutcome(choice, { winMsg: 'Investice vystřelila nahoru!', loseMsg: 'Bublina splaskla. Další zkušenost do portfolia.' });
    const { actualDelta, shielded } = applyCoinDelta(player, out.coins, 'invest', tileIndex);
    const evs = inv.choices.map(expectedValue);
    const myEv = expectedValue(choice), best = Math.max(...evs);
    recordRisk(player, myEv, best);
    setFeedback(document.getElementById('card-feedback'), `${out.msg} (${formatDelta(actualDelta, shielded)})`, actualDelta >= 0);
    const verdict = myEv >= best - 1e-9
      ? 'Zvolil(a) jsi nejvyšší očekávanou hodnotu.'
      : `Nejlepší volba měla EV ${fmtNum(best, 2)} 🪙, tvoje ${fmtNum(myEv, 2)} 🪙. Rozdíl je cena za riziko (nebo za štěstí).`;
    const el = document.getElementById('card-lesson');
    if (el) {
      el.innerHTML = `<strong>📊 EV tvé volby: ${fmtNum(myEv, 2)} 🪙.</strong> ${verdict}<br><small>${escapeHtml(inv.lesson || '')}</small>`;
      el.hidden = false;
    }
    addConcept(player, 'Očekávaná hodnota', 'EV = p · výhra + (1 − p) · ztráta. Racionální, rizikově neutrální investor volí nejvyšší EV.');
    playSound(actualDelta >= 0 ? 'coin' : 'loss');
    if (choice.skipTurn) player.skipTurn = true;
  });
  await done;
}

/* ---------------------------------------------------------------- šance a pauza */

export async function showChanceModal(player, tileIndex) {
  const ch = pickUnused('chances', chances, modePredicate(player));
  const out = resolveOutcome(ch);
  const { actualDelta, shielded } = applyCoinDelta(player, out.coins, 'chance', tileIndex);
  playSound(actualDelta >= 0 ? 'coin' : 'loss');
  await infoModal(`
    ${badge('chance')}
    <div class="modal-title">${ch.title}</div>
    <div class="modal-desc">${ch.desc}</div>
    <div class="modal-feedback ${actualDelta >= 0 ? 'positive' : 'negative'} show">${ch.feedback || ''} (${formatDelta(actualDelta, shielded)})</div>`);
}

export async function showRestModal(player, tileIndex) {
  const rest = pickUnused('rest', restTiles, modePredicate(player));
  applyCoinDelta(player, rules.restCoins, 'rest', tileIndex);
  playSound('coin');
  await infoModal(`
    ${badge('rest')}
    <div class="modal-title">${rest.title}</div>
    <div class="modal-desc">${rest.desc}</div>
    <div class="modal-feedback positive show">+${rules.restCoins} 🪙 za zasloužený oddych</div>`);
}

/* ---------------------------------------------------------------- pohybová pole */

const MOVES = {
  boost: { steps: 3, badge: 'Zelená vlna ⚡', title: 'Šalina má přednost!', desc: 'Chytil(a) jsi ideální přestup a posouváš se o 3 pole dopředu.', fb: '+3 pole dopředu', pos: true },
  setback: { steps: -3, badge: 'Výluka 🛑', title: 'Rozkopaná ulice v Brně!', desc: 'Objížďka tě vrací o 3 pole zpátky. Klasika.', fb: '−3 pole zpět', pos: false }
};

export async function showMoveModal(player, type) {
  const m = MOVES[type];
  if (gameState.quick) {
    showQuickMessage(`${m.badge} ${m.fb}`);
    await moveBy(player, m.steps);
    return;
  }
  const done = showModal(`<div class="modal-body">
    <span class="modal-badge event">${m.badge}</span>
    <div class="modal-title">${m.title}</div>
    <div class="modal-desc">${m.desc}</div>
    <div class="modal-feedback ${m.pos ? 'positive' : 'negative'} show">${m.fb}</div></div>`);
  await moveBy(player, m.steps);
  attachContinueButton();
  await done;
}

export async function showDoubleModal(player) {
  player.doubleNext = true;
  renderHUD();
  if (gameState.quick) { showQuickMessage('✖️2 Příští hod se zdvojnásobí'); return; }
  await infoModal(`
    <span class="modal-badge event">Dvojnásobek ✖️2</span>
    <div class="modal-title">Pákový efekt!</div>
    <div class="modal-desc">Tvůj příští hod kostkou se znásobí dvěma. Páka násobí zisky i ztráty, tady naštěstí jen kroky.</div>
    <div class="modal-feedback positive show">Příští hod ×2</div>`, 'Super →');
}

export async function moveBy(player, steps) {
  const target = Math.min(Math.max(player.tile + steps, 0), gameState.tiles.length - 1);
  const inc = steps > 0 ? 1 : -1;
  for (let i = player.tile; i !== target;) {
    i += inc;
    moveToken(player, i, 220);
    player.visited.add(i);
    await sleep(200);
  }
  player.tile = target;
  updateTileStates();
  renderHUD();
  scrollToPlayer(player);
}
