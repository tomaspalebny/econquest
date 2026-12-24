/* ============================================================
   ECONQUEST v5 — Výukové sledování: témata, pojmy, opravák, výpis
   ============================================================ */

import { escapeHtml } from './util.js';

export function initLearning(player) {
  player.topicStats = {};      // { tag: { ok, total } }
  player.concepts = new Map(); // pojem -> vysvětlení
  player.retryQueue = [];      // id otázek zodpovězených špatně
  player.riskChoices = [];     // { ev, bestEv }
}

export function recordAnswer(player, quiz, correct) {
  for (const tag of quiz.tags || ['obecné']) {
    const s = (player.topicStats[tag] ||= { ok: 0, total: 0 });
    s.total += 1;
    if (correct) s.ok += 1;
  }
  if (!correct && !player.retryQueue.includes(quiz.id)) player.retryQueue.push(quiz.id);
  if (correct) player.retryQueue = player.retryQueue.filter(id => id !== quiz.id);
  if (quiz.tags?.[0]) addConcept(player, quiz.tags[0], quiz.explain);
}

export function addConcept(player, name, lesson) {
  if (!name || player.concepts.has(name)) return;
  player.concepts.set(name, lesson || '');
}

export function recordRisk(player, ev, bestEv) {
  player.riskChoices.push({ ev, bestEv });
}

function weakTopics(player) {
  return Object.entries(player.topicStats)
    .filter(([, s]) => s.ok < s.total)
    .sort((a, b) => (a[1].ok / a[1].total) - (b[1].ok / b[1].total))
    .slice(0, 3)
    .map(([t]) => t);
}

function riskProfile(player) {
  const r = player.riskChoices;
  if (!r.length) return null;
  const lost = r.reduce((sum, x) => sum + (x.bestEv - x.ev), 0);
  if (lost < 0.5) return '📈 Racionální investor: volil(a) jsi téměř vždy nejvyšší očekávanou hodnotu.';
  if (lost < 3) return `🎲 Mírný hazardér: na očekávané hodnotě jsi „ztratil(a)“ ${lost.toFixed(1)} 🪙.`;
  return `🎰 Milovník rizika: na očekávané hodnotě jsi „ztratil(a)“ ${lost.toFixed(1)} 🪙. Štěstí není strategie.`;
}

/** HTML „výpisu z indexu“ pro jednoho hráče. */
export function renderTranscript(player) {
  const rows = Object.entries(player.topicStats)
    .sort((a, b) => b[1].total - a[1].total)
    .map(([tag, s]) => {
      const pct = Math.round((s.ok / s.total) * 100);
      return `<div class="tr-row"><span>${escapeHtml(tag)}</span>
        <span class="tr-bar"><span style="width:${pct}%"></span></span>
        <strong>${s.ok}/${s.total}</strong></div>`;
    }).join('');
  const weak = weakTopics(player);
  const risk = riskProfile(player);
  return `
    <div class="transcript">
      <div class="tr-title">📜 Výpis z indexu: ${escapeHtml(player.name)}</div>
      ${rows || '<div class="tr-empty">Žádný kvíz. Příště zkus víc štěstí na kostce.</div>'}
      ${weak.length ? `<div class="tr-weak">Zopakuj si: <strong>${weak.map(escapeHtml).join(', ')}</strong></div>` : ''}
      ${risk ? `<div class="tr-risk">${risk}</div>` : ''}
    </div>`;
}

/** Stáhne textový tahák pojmů, se kterými se hráč setkal. */
export function downloadCheatSheet(player) {
  const lines = [`ECONQUEST – tahák pojmů (${player.name})`, ''];
  for (const [name, lesson] of player.concepts) lines.push(`• ${name}: ${lesson}`);
  const weak = weakTopics(player);
  if (weak.length) lines.push('', `K zopakování: ${weak.join(', ')}`);
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `econquest-tahak-${player.name.replace(/[^\p{L}\p{N}_-]/gu, '') || 'hrac'}.txt`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
