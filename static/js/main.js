/* ============================================================
   ECONQUEST v4 — Main Entry Point
   ============================================================ */

import { showScreen } from './screen-manager.js';
import { setupAudioInit } from './audio.js';
import { initRegistration } from './registration.js';
import { initLeaderboard } from './leaderboard.js';
import { setupGameControls } from './game-engine.js';

function init() {
  setupAudioInit();
  initRegistration();
  initLeaderboard();
  setupGameControls();

  // Register service worker for PWA offline support
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {/* non-blocking */});
  }

  // Wire landing buttons
  document.getElementById('btn-start')?.addEventListener('click', () => showScreen('registration'));
  document.getElementById('btn-leaderboard')?.addEventListener('click', () => showScreen('leaderboard'));
  document.getElementById('btn-howtoplay')?.addEventListener('click', () => showScreen('howtoplay'));
  document.getElementById('btn-htp-back')?.addEventListener('click', () => showScreen('landing'));

  showScreen('landing');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
