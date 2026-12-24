/* ============================================================
   ECONQUEST v5 — Speciální mechaniky: checkpointy, rozcestí,
   brigáda, aukce, verdikt detektivky, obchod, potvrzení
   ============================================================ */

import { rules, story } from './game-data.js';
import { gameState, applyCoinDelta, showQuickMessage } from './game-engine.js';
import { playSound } from './audio.js';
import { renderHUD } from './board-renderer.js';
import { showModal, closeModal, attachContinueButton, infoModal, choiceModal, badge } from './modal-core.js';
import { moveBy } from './cards.js';
import { showQuizModal } from './quiz.js';
import { addConcept } from './learning.js';
import { escapeHtml, shuffle } from './util.js';

/* ---------------------------------------------------------------- checkpoint */

export async function showCheckpoint(player, cp, tileIndex) {
  const overlay = document.getElementById('checkpoint-overlay');
  const card = document.getElementById('checkpoint-card');
  const body = card?.querySelector('.checkpoint-card-body');
  const img = card?.querySelector('img');
  if (!card || !body) return;
  if (img) { img.src = cp.image || './images/loc-econ-muni.jpg'; img.style.display = 'block'; }

  const tipText = cp[`tip_${player.mode}`] || cp.tip;
  const label = player.mode === 'student' ? '📘 Princip' : '🎓';
  applyCoinDelta(player, rules.checkpointCoins, 'checkpoint', tileIndex);

  body.innerHTML = `
    <div class="checkpoint-card-name">📍 ${cp.name} <span class="cp-bonus">+${rules.checkpointCoins} 🪙</span></div>
    <div class="checkpoint-card-desc">${cp.desc}</div>
    ${tipText ? `<div class="checkpoint-tip">${label} ${tipText}</div>` : ''}
    <button type="button" class="btn-continue" id="checkpoint-continue">Pokračovat →</button>`;
  overlay?.classList.add('show');
  card.classList.add('show');
  playSound('coin');
  await new Promise(resolve => {
    document.getElementById('checkpoint-continue')?.addEventListener('click', () => {
      overlay?.classList.remove('show');
      card.classList.remove('show');
      resolve();
    }, { once: true });
  });
}

/* ---------------------------------------------------------------- rozcestí */

export async function showFork(player, tileIndex) {
  const f = rules.fork;
  const pick = await choiceModal(`
    ${badge('fork')}<span class="concept-tag">Náklady obětované příležitosti</span>
    <div class="modal-title">Rozcestí na Moraváku</div>
    <div class="modal-desc">Rychle přes Kounicovu, nebo vyhlídkou přes Špilberk? Každá volba něco stojí: čas, nebo jistotu.</div>`,
    [`🏃 Zkratka: +${f.fastSteps} pole, ale revizor v šalině tě vyzkouší (špatná odpověď = pokuta ${f.fastPenalty} 🪙)`,
     `🏰 Vyhlídka: zůstaneš, kde jsi, ale kocháš se (+${f.scenicCoins} 🪙 jistě)`]);
  addConcept(player, 'Náklady obětované příležitosti', 'Hodnota nejlepší alternativy, které se vzdáš. Zkratka šetří čas, ale nese riziko.');
  if (pick === 0) {
    await moveBy(player, f.fastSteps);
    const before = player.correctAnswers;
    await showQuizModal(player, player.tile);
    if (player.correctAnswers === before) {
      applyCoinDelta(player, -f.fastPenalty, 'fork', tileIndex);
      showQuickMessage(`🎫 Revizor nebyl spokojen: −${f.fastPenalty} 🪙`);
    }
  } else {
    applyCoinDelta(player, f.scenicCoins, 'fork', tileIndex);
    showQuickMessage(`🏰 Výhled ze Špilberku: +${f.scenicCoins} 🪙`);
  }
}

/* ---------------------------------------------------------------- brigáda */

export async function maybeOfferJob(player) {
  if (player.job || player.jobDone || player.mode === 'employee') return;
  if (Math.random() > rules.job.offerChance) return;
  const pay = rules.job.pay;
  const pick = await choiceModal(`
    ${badge('job')}<span class="concept-tag">Rozhodování na okraji</span>
    <div class="modal-title">Brigáda ve skladu Alzy 📦</div>
    <div class="modal-desc">Každý tah můžeš místo hodu kostkou odpracovat směnu. Mzda za směnu klesá (${pay.join(' → ')} 🪙), protože únava roste. Kdy odejít?</div>`,
    ['💼 Beru brigádu', '🙅 Ne, jdu dál']);
  if (pick === 0) player.job = { shift: 0 };
  else player.jobDone = true;
}

/** Volá se na začátku tahu. Vrací true, pokud hráč tento tah pracoval. */
export async function handleJobTurn(player) {
  if (!player.job) return false;
  const pay = rules.job.pay;
  const n = player.job.shift;
  if (n >= pay.length) { player.job = null; player.jobDone = true; return false; }
  const pick = await choiceModal(`
    ${badge('job')}
    <div class="modal-title">Směna č. ${n + 1}</div>
    <div class="modal-desc">Dnešní směna vynese <strong>+${pay[n]} 🪙</strong>, ale nepohneš se. Hod kostkou tě posune v průměru o 3,5 pole k cíli a bonusům.</div>`,
    [`💼 Pracuji (+${pay[n]} 🪙)`, '🎲 Končím a házím']);
  if (pick === 0) {
    applyCoinDelta(player, pay[n], 'job', player.tile);
    player.job.shift += 1;
    playSound('coin');
    return true;
  }
  player.job = null;
  player.jobDone = true;
  addConcept(player, 'Klesající mezní produkt', 'Každá další směna přinese méně. Racionální je skončit, když mezní přínos klesne pod náklad obětované příležitosti.');
  await infoModal(`<div class="modal-title">Konec brigády</div>
    <div class="modal-desc">Odešel(a) jsi po ${n} směnách. Rozhodl(a) ses na okraji: mezní mzda klesla pod hodnotu postupu po mapě.</div>`, 'Házet →');
  return false;
}

/* ---------------------------------------------------------------- aukce (2+ hráči) */

export async function maybeAuction(player) {
  const active = gameState.players.filter(p => !p.finished);
  if (gameState.auctionDone || active.length < 2 || player.tile < rules.auction.tile) return;
  gameState.auctionDone = true;

  await infoModal(`
    ${badge('auction')}<span class="concept-tag">Aukce druhé ceny (Vickrey)</span>
    <div class="modal-title">Aukce na Zelňáku 🥕</div>
    <div class="modal-desc">Trhovkyně draží <strong>Protiinflační štít</strong>. Každý napíše tajnou nabídku. Vyhraje nejvyšší, ale <strong>zaplatí druhou nejvyšší</strong> nabídku. Tip: v takové aukci se vyplatí nabídnout přesně tolik, kolik ti štít stojí za to.</div>`, 'Začít dražbu →');

  const bids = [];
  for (const p of active) {
    const bid = await askBid(p);
    bids.push({ p, bid });
  }
  bids.sort((a, b) => b.bid - a.bid);
  const [first, second] = bids;
  const price = second ? second.bid : 0;
  let resultHtml;
  if (first.bid <= 0) {
    resultHtml = 'Nikdo nic nenabídl. Trhovkyně si štít nechá a bručí něco o neefektivním trhu.';
  } else {
    first.p.shield = true;
    if (price > 0) applyCoinDelta(first.p, -price, 'auction', first.p.tile);
    resultHtml = `Vyhrává <strong>${escapeHtml(first.p.name)}</strong> s nabídkou ${first.bid} 🪙 a platí druhou nejvyšší nabídku: <strong>${price} 🪙</strong>.`;
  }
  for (const { p } of bids) addConcept(p, 'Aukce druhé ceny', 'Ve Vickreyho aukci je dominantní strategií nabídnout svou skutečnou ochotu platit.');
  renderHUD();
  await infoModal(`<div class="modal-title">Výsledek aukce</div>
    <div class="modal-desc">${resultHtml}</div>
    <div class="auction-bids">${bids.map(b => `<div>${escapeHtml(b.p.name)}: ${b.bid} 🪙</div>`).join('')}</div>`);
}

function askBid(p) {
  const done = showModal(`<div class="modal-body">
    <div class="modal-title">🤫 ${escapeHtml(p.name)}, tvoje tajná nabídka</div>
    <div class="modal-desc">Ostatní nekoukají. Máš ${p.coins} 🪙.</div>
    <form id="bid-form" class="quiz-number">
      <input id="bid-input" type="password" inputmode="numeric" placeholder="0–${p.coins}" autocomplete="off">
      <button type="submit" class="btn-choice">Potvrdit</button>
    </form></div>`);
  document.getElementById('bid-input')?.focus();
  document.getElementById('bid-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Math.floor(Number(document.getElementById('bid-input').value));
    closeModal(Number.isFinite(v) ? Math.min(Math.max(v, 0), Math.max(p.coins, 0)) : 0);
  });
  return done;
}

/* ---------------------------------------------------------------- verdikt (studenti) */

export async function showVerdict(player, tileIndex) {
  const s = story?.suspects_student;
  if (player.mode !== 'student' || !s) return;
  const opts = shuffle(s.options);
  const pick = await choiceModal(`
    ${badge('verdict')}
    <div class="modal-title">${s.question}</div>
    <div class="modal-desc">Projdi si stopy z kapitol. Dr. Marginal čeká se šálkem kávy (s neelastickou poptávkou).</div>`,
    opts.map(o => o.text));
  const ok = opts[pick]?.correct;
  if (ok) applyCoinDelta(player, rules.culpritBonus, 'culprit', tileIndex);
  addConcept(player, 'Nákladový šok', 'Posun nabídky doleva zvýší cenu. Neelastická poptávka a tržní síla určí, kolik z toho zaplatí kupující.');
  playSound(ok ? 'correct' : 'wrong');
  await infoModal(`<div class="modal-title">${ok ? '🕵️ Případ vyřešen' : '📝 Posudek oponenta'}</div>
    <div class="modal-desc">${ok ? s.right : s.wrong}</div>`);
}

/* ---------------------------------------------------------------- obchod */

export function shopPrice(player, item) {
  const base = rules.shop[item].price;
  return player.tile >= rules.inflation.fromTile ? base + rules.inflation.add : base;
}

export async function openShopModal(player) {
  const sh = rules.shop;
  const pBoost = shopPrice(player, 'boost'), pShield = shopPrice(player, 'shield'), pConsult = shopPrice(player, 'consult');
  const infl = player.tile >= rules.inflation.fromTile;
  const items = [
    { id: 'boost', price: pBoost, can: player.coins >= pBoost && player.diceBoost === 0,
      label: `🚀 <strong>Šalina Express (${pBoost} 🪙)</strong>: +${sh.boost.steps} k příštímu hodu. Investice do času.${player.diceBoost > 0 ? ' (aktivní)' : ''}` },
    { id: 'shield', price: pShield, can: player.coins >= pShield && !player.shield,
      label: `🛡️ <strong>Protiinflační štít (${pShield} 🪙)</strong>: zruší příští ztrátu. Pojistná prémie za jistotu.${player.shield ? ' (aktivní)' : ''}` },
    { id: 'consult', price: pConsult, can: player.coins >= pConsult && !player.freeFifty,
      label: `☕ <strong>Konzultace u Dr. Marginala (${pConsult} 🪙)</strong>: příští 50/50 zdarma. Kolik stojí informace?${player.freeFifty ? ' (aktivní)' : ''}` }
  ];
  const done = showModal(`<div class="modal-body">
    ${badge('shop')}
    <div class="modal-title">🎒 Ekonomický batůžek</div>
    <div class="modal-desc">Máš <strong>${player.coins} 🪙</strong>.${infl ? ' <em class="infl-note">📈 Blíž ke kampusu vládne inflace: všechny ceny +' + rules.inflation.add + ' 🪙. Nominální cena roste, reálná hodnota zboží ne.</em>' : ''}</div>
    <div class="modal-choices" id="shop-choices">${items.map(it =>
      `<button type="button" class="btn-choice" data-item="${it.id}" ${it.can ? '' : 'disabled'}>${it.label}</button>`).join('')}</div>
    <button type="button" class="btn-continue" id="shop-close">Zavřít</button></div>`);

  document.querySelectorAll('#shop-choices .btn-choice').forEach(btn => {
    btn.addEventListener('click', () => {
      const it = items.find(x => x.id === btn.dataset.item);
      if (!it?.can || player.coins < it.price) return;
      if (it.id === 'boost') player.diceBoost = sh.boost.steps;
      if (it.id === 'shield') player.shield = true;
      if (it.id === 'consult') player.freeFifty = true;
      applyCoinDelta(player, -it.price, 'shop_buy', player.tile);
      playSound('coin');
      showQuickMessage({ boost: '🚀 Šalina Express připravena', shield: '🛡️ Štít aktivován', consult: '☕ Dr. Marginal tě čeká u příští otázky' }[it.id]);
      closeModal();
    }, { once: true });
  });
  document.getElementById('shop-close')?.addEventListener('click', () => closeModal(), { once: true });
  await done;
}

export async function openConfirmModal(title, desc) {
  const pick = await choiceModal(`<div class="modal-title">${title}</div><div class="modal-desc">${desc}</div>`,
    ['Zůstat ve hře', 'Ano, odejít']);
  return pick === 1;
}

export { attachContinueButton };
