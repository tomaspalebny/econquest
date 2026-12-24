/* ============================================================
   ECONQUEST v4 — Main Entry Point
   ============================================================ */

import { loadGameData, tileTypes } from './game-data.js';
import { showScreen, goBack } from './screen-manager.js';
import { setupAudioInit } from './audio.js';
import { initRegistration } from './registration.js';
import { initLeaderboard } from './leaderboard.js';
import { setupGameControls, setGameTiles } from './game-engine.js';

async function init() {
  await loadGameData();
  setGameTiles(tileTypes);

  setupAudioInit();
  initRegistration();
  initLeaderboard();
  setupGameControls();

  // Register service worker for PWA offline support
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {/* non-blocking */});
  }

  // Wire landing buttons
  document.getElementById('btn-start')?.addEventListener('click', () => showScreen('registration'));
  document.getElementById('btn-leaderboard')?.addEventListener('click', () => showScreen('leaderboard'));
  document.getElementById('btn-howtoplay')?.addEventListener('click', () => showScreen('howtoplay'));
  document.getElementById('btn-htp-back')?.addEventListener('click', () => goBack('landing'));

  showScreen('landing');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init().catch(err => console.error('Failed to initialise ECONQUEST:', err));
}
