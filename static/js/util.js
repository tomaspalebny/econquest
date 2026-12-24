/* ============================================================
   ECONQUEST v5 — Utilities (escaping, randomness, outcomes)
   ============================================================ */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape any user-provided string before inserting into HTML. */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ESC[ch]);
}

export function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Resolve a choice/card with fixed `coins` or `random: {prob, win, lose}`. */
export function resolveOutcome(choice, defaults = {}) {
  if (choice.random) {
    const win = Math.random() < choice.random.prob;
    return {
      coins: win ? choice.random.win : choice.random.lose,
      win,
      msg: win ? (choice.random.winMsg || defaults.winMsg || 'Vyšlo to!')
               : (choice.random.loseMsg || defaults.loseMsg || 'Tentokrát ne.')
    };
  }
  return { coins: choice.coins || 0, win: null, msg: choice.feedback || '' };
}

/** Expected value of a choice in coins. */
export function expectedValue(choice) {
  if (choice.random) {
    const { prob, win, lose } = choice.random;
    return prob * win + (1 - prob) * lose;
  }
  return choice.coins || 0;
}

export function formatDelta(delta, shielded = false) {
  if (shielded) return '🛡️ 0 🪙 (štít)';
  return `${delta > 0 ? '+' : ''}${delta} 🪙`;
}

export function fmtNum(x, digits = 1) {
  return Number(x).toLocaleString('cs-CZ', { maximumFractionDigits: digits });
}
