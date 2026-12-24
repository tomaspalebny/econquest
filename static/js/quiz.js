/* ============================================================
   ECONQUEST v5 — Kvízy: míchání odpovědí, číselné otázky,
   grafy, opravák a tajná knihovna
   ============================================================ */

import { quizzes, rules } from './game-data.js';
import { applyCoinDelta, showQuickMessage } from './game-engine.js';
import { playSound } from './audio.js';
import { getStreakMessage } from './story.js';
import { showModal, closeModal, attachContinueButton, setFeedback, disableAll, badge } from './modal-core.js';
import { shuffle, escapeHtml } from './util.js';
import { renderFigure } from './figures.js';
import { recordAnswer } from './learning.js';

const used = new Set();
export function resetQuizHistory() { used.clear(); }

/** Pool otázek pro režim. Studenti mají vlastní (těžší) sadu, maturanti both+maturant. */
export function quizPool(mode) {
  if (mode === 'student') return quizzes.filter(q => q.mode === 'student');
  if (mode === 'employee') return quizzes.filter(q => q.mode === 'employee');
  return quizzes.filter(q => !q.mode || q.mode === 'both' || q.mode === 'maturant');
}

function pickQuiz(player, { minDiff = 1, exclude = [] } = {}) {
  let pool = quizPool(player.mode).filter(q => q.diff >= minDiff && !exclude.includes(q.id));
  if (!pool.length) pool = quizPool(player.mode);
  let fresh = pool.filter(q => !used.has(q.id));
  if (!fresh.length) { pool.forEach(q => used.delete(q.id)); fresh = pool; }
  const q = fresh[Math.floor(Math.random() * fresh.length)];
  used.add(q.id);
  return q;
}

/** Vrátí otázku z opraváku, pokud na ni přijde řada. */
function pickRetry(player) {
  if (!player.retryQueue?.length || Math.random() > rules.retry.chance) return null;
  const id = player.retryQueue[0];
  return quizzes.find(q => q.id === id) || null;
}

/**
 * Zobrazí kvíz.
 * opts.kind: 'normal' | 'retry' | 'library'
 */
export async function showQuizModal(player, tileIndex, opts = {}) {
  let kind = opts.kind || 'normal';
  let quiz = opts.quiz;
  if (!quiz && kind === 'normal') {
    const retry = pickRetry(player);
    if (retry) { quiz = retry; kind = 'retry'; }
  }
  if (!quiz) quiz = pickQuiz(player, { minDiff: kind === 'library' ? 3 : 1 });

  let reward = quiz.reward;
  if (kind === 'retry') reward = Math.max(1, Math.ceil(quiz.reward * rules.retry.rewardFactor));
  if (kind === 'library') reward = rules.library.reward;

  const isNumber = quiz.type === 'number';
  // Zamíchat možnosti: uchováme původní index kvůli vyhodnocení.
  const order = shuffle(quiz.opts.map((_, i) => i));
  const fifty = rules.lifelines.fifty, swap = rules.lifelines.swap;
  const freeFifty = !!player.freeFifty;
  const lifelines = kind === 'normal' && !isNumber ? `
      <div class="quiz-lifelines" id="quiz-lifelines">
        <button type="button" class="btn-lifeline" id="btn-5050" ${(freeFifty || player.coins >= fifty) ? '' : 'disabled'}>💡 50/50 (${freeFifty ? 'konzultace zdarma' : fifty + ' 🪙'})</button>
        <button type="button" class="btn-lifeline" id="btn-swap-q" ${player.coins >= swap ? '' : 'disabled'}>🔄 Jiná otázka (${swap} 🪙)</button>
      </div>` : '';

  const intro = kind === 'retry'
    ? '<div class="quiz-kind">Tahle otázka ti minule nevyšla. Druhý pokus, poloviční odměna.</div>'
    : kind === 'library'
      ? '<div class="quiz-kind">Tři správně za sebou ti otevřely tajnou knihovnu na Lipové. Jedna těžká otázka, žádná ztráta.</div>'
      : '';

  const answerHtml = isNumber
    ? `<form class="quiz-number" id="quiz-number">
         <input type="text" inputmode="decimal" id="quiz-number-input" placeholder="Tvůj výsledek" autocomplete="off" required>
         <button type="submit" class="btn-choice">Odeslat</button>
       </form>`
    : `<div class="quiz-options" id="quiz-options">${order.map(i =>
        `<button type="button" class="btn-choice" data-idx="${i}">${quiz.opts[i]}</button>`).join('')}</div>`;

  const html = `
    <div class="modal-body">
      ${badge(kind === 'normal' ? 'quiz' : kind, 'quiz')}
      ${quiz.tags?.[0] ? `<span class="concept-tag">${escapeHtml(quiz.tags[0])}</span>` : ''}
      ${intro}
      <div class="modal-title">${quiz.q}</div>
      ${quiz.figure ? renderFigure(quiz.figure) : ''}
      <div class="quiz-difficulty">Obtížnost: ${'⭐'.repeat(quiz.diff)} • Odměna: +${reward} 🪙</div>
      ${lifelines}
      ${answerHtml}
      <div class="modal-feedback" id="quiz-feedback"></div>
    </div>`;
  const done = showModal(html);

  let answered = false;
  const answer = (correct, chosenIdx) => {
    if (answered) return;
    answered = true;
    handleQuizAnswer(player, quiz, correct, chosenIdx, tileIndex, reward, kind);
  };

  if (isNumber) {
    document.getElementById('quiz-number')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = document.getElementById('quiz-number-input').value.replace(/\s/g, '').replace(',', '.');
      const val = Number(raw);
      const ok = Number.isFinite(val) && Math.abs(val - quiz.answer) <= (quiz.tolerance || 0) + 1e-9;
      document.getElementById('quiz-number-input').disabled = true;
      disableAll('#quiz-number button');
      answer(ok, null);
    });
    document.getElementById('quiz-number-input')?.focus();
  } else {
    document.querySelectorAll('#quiz-options .btn-choice').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        answer(idx === quiz.correct, idx);
      });
    });
  }

  document.getElementById('btn-5050')?.addEventListener('click', (e) => {
    if (answered) return;
    if (player.freeFifty) player.freeFifty = false;
    else if (player.coins >= fifty) applyCoinDelta(player, -fifty, 'lifeline_5050', tileIndex);
    else return;
    e.currentTarget.disabled = true;
    playSound('coin');
    shuffle(quiz.opts.map((_, i) => i).filter(i => i !== quiz.correct)).slice(0, 2).forEach(idx => {
      const b = document.querySelector(`#quiz-options .btn-choice[data-idx="${idx}"]`);
      if (b) { b.disabled = true; b.classList.add('eliminated'); }
    });
  });

  document.getElementById('btn-swap-q')?.addEventListener('click', () => {
    if (answered || player.coins < swap) return;
    answered = true;
    applyCoinDelta(player, -swap, 'lifeline_swap', tileIndex);
    closeModal();
    showQuizModal(player, tileIndex, { quiz: pickQuiz(player, { exclude: [quiz.id] }) });
  });

  await done;
}

function handleQuizAnswer(player, quiz, correct, selected, tileIndex, reward, kind) {
  const feedback = document.getElementById('quiz-feedback');
  disableAll('#quiz-lifelines .btn-lifeline');
  document.querySelectorAll('#quiz-options .btn-choice').forEach(b => {
    b.disabled = true;
    const i = Number(b.dataset.idx);
    if (i === quiz.correct) b.classList.add('correct');
    else if (i === selected) b.classList.add('wrong');
  });

  player.totalQuizzes += 1;
  recordAnswer(player, quiz, correct);
  const eventName = kind === 'library' ? 'library' : 'quiz_answer';
  const numberNote = quiz.type === 'number' ? ` Správný výsledek: ${quiz.answer}.` : '';

  if (correct) {
    player.correctAnswers += 1;
    player.streak += 1;
    player.maxStreak = Math.max(player.maxStreak, player.streak);
    applyCoinDelta(player, reward, eventName, tileIndex, true);

    let bonusNote = '';
    if (player.streak % rules.streak.every === 0) {
      applyCoinDelta(player, rules.streak.bonus, 'streak_bonus', tileIndex);
      bonusNote = ` 🔥 Série ${player.streak}× (+${rules.streak.bonus} 🪙)`;
      if (!player.libraryUsed && kind !== 'library') player.libraryPending = true;
    }
    const streakMsg = getStreakMessage(player.streak, player.mode);
    if (streakMsg) showQuickMessage(streakMsg);
    setFeedback(feedback, `Správně! ${quiz.explain} (+${reward} 🪙)${bonusNote}`, true);
    playSound('correct');
  } else {
    if (kind !== 'library') player.streak = 0;
    applyCoinDelta(player, 0, eventName, tileIndex, false);
    const why = quiz.why_wrong ? ` ${quiz.why_wrong}` : '';
    const later = kind === 'library' ? '' : ' Otázka se ti ještě vrátí v opraváku.';
    setFeedback(feedback, `Těsně vedle.${numberNote} ${quiz.explain}${why}${later}`, false);
    playSound('wrong');
  }
  attachContinueButton();
}

/** Tajná knihovna: jednorázová těžká otázka po sérii. */
export async function maybeLibrary(player, tileIndex) {
  if (!player.libraryPending) return;
  player.libraryPending = false;
  player.libraryUsed = true;
  await showQuizModal(player, tileIndex, { kind: 'library' });
}
