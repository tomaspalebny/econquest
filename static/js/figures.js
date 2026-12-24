/* ============================================================
   ECONQUEST v5 — Mini SVG grafy nabídky a poptávky ke kvízům
   ============================================================ */

const W = 220, H = 150;
const line = (x1, y1, x2, y2, cls, dash = false) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"${dash ? ' stroke-dasharray="5 4"' : ''}/>`;
const label = (x, y, t, cls = 'fig-label') => `<text x="${x}" y="${y}" class="${cls}">${t}</text>`;

function axes() {
  return line(25, 10, 25, H - 20, 'fig-axis') + line(25, H - 20, W - 10, H - 20, 'fig-axis')
    + label(8, 18, 'P') + label(W - 20, H - 6, 'Q');
}
const D = (dx = 0, dash = false, name = 'D') =>
  line(40 + dx, 20, 180 + dx, 120, 'fig-d', dash) + label(182 + dx, 120, name);
const S = (dx = 0, dash = false, name = 'S') =>
  line(40 + dx, 120, 180 + dx, 20, 'fig-s', dash) + label(182 + dx, 24, name);

const FIGS = {
  'sd-demand': () => axes() + D(0, true, 'D₀') + D(30, false, 'D₁') + S(),
  'sd-both': () => axes() + D(0, true, 'D₀') + D(30, false, 'D₁') + S(0, true, 'S₀') + S(-30, false, 'S₁'),
  'sd-move': () => axes() + D() + S(0, true, 'S₀') + S(-30, false, 'S₁')
    + `<circle cx="110" cy="70" r="3" class="fig-pt"/><circle cx="95" cy="59" r="3" class="fig-pt"/>`
};

export function renderFigure(name) {
  const f = FIGS[name];
  if (!f) return '';
  return `<svg class="quiz-figure" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graf nabídky a poptávky">${f()}</svg>`;
}
