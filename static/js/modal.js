/* ============================================================
   ECONQUEST v5 — Tile dispatcher
   Každý typ políčka má handler v TILE_HANDLERS. Nový typ pole
   = nový záznam v mapě (a v data/tiles.json).
   ============================================================ */

import { tileTypes, checkpoints, rules } from './game-data.js';
import { gameState, nextTurn, showQuickMessage, applyCoinDelta } from './game-engine.js';
import { checkChapter, getTileMessage, getLowCoinsWarning } from './story.js';
import { infoModal } from './modal-core.js';
import { showQuizModal, maybeLibrary, resetQuizHistory } from './quiz.js';
import {
  showEventModal, showInvestModal, showChanceModal, showRestModal,
  showMoveModal, showDoubleModal, resetCardHistory
} from './cards.js';
import {
  showCheckpoint, showFork, maybeOfferJob, maybeAuction, showVerdict,
  openShopModal, openConfirmModal
} from './specials.js';

export { closeModal } from './modal-core.js';
export { openShopModal, openConfirmModal };

export function resetModalHistory() {
  resetQuizHistory();
  resetCardHistory();
}

async function handleFinish(player, tileIndex) {
  await showVerdict(player, tileIndex);
  player.finished = true;
  player.rank = gameState.players.filter(p => p.finished).length;
  const bonus = rules.finishBonus[player.rank - 1] || 0;
  if (bonus > 0) applyCoinDelta(player, bonus, 'finish_bonus', tileIndex);
  await infoModal(`
    <span class="modal-badge checkpoint">🎓 Cíl!</span>
    <div class="modal-title">${player.mode === 'student' ? 'Případ uzavřen' : 'Dorazil(a) jsi na ECON MUNI!'}</div>
    <div class="modal-desc">Umístění v cíli: <strong>${player.rank}. místo</strong>${bonus > 0 ? `, cílový bonus <strong>+${bonus} 🪙</strong>` : '.'}</div>`, 'Dokončit →');
}

const TILE_HANDLERS = {
  finish: handleFinish,
  event: showEventModal,
  quiz: showQuizModal,
  invest: showInvestModal,
  chance: showChanceModal,
  rest: async (p, i) => { await showRestModal(p, i); await maybeOfferJob(p); },
  boost: (p) => showMoveModal(p, 'boost'),
  setback: (p) => showMoveModal(p, 'setback'),
  double: showDoubleModal
};

export async function handleTile(player, tileIndex) {
  const checkpoint = checkpoints[tileIndex];
  if (checkpoint) {
    await showCheckpoint(player, checkpoint, tileIndex);
    await checkChapter(tileIndex, player.mode);
    if (tileIndex === rules.fork.tile) await showFork(player, tileIndex);
  }

  const type = tileTypes[player.tile === tileIndex ? tileIndex : player.tile];
  const handler = TILE_HANDLERS[type];
  if (handler) await handler(player, player.tile);

  await maybeLibrary(player, player.tile);
  await maybeAuction(player);

  if (!player.finished) {
    const lowWarn = getLowCoinsWarning(player.coins);
    const msg = lowWarn || getTileMessage(type);
    if (msg) showQuickMessage(msg);
  }
  nextTurn();
}
