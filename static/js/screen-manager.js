/* ============================================================
   ECONQUEST v4 — Screen Manager
   ============================================================ */

let currentScreen = 'landing';
let previousScreen = 'landing';

export function showScreen(id) {
  if (id !== currentScreen) {
    previousScreen = currentScreen;
    currentScreen = id;
  }
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active', 'fade-in'));
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active', 'fade-in');
  }
}

export function getCurrentScreen() {
  return currentScreen;
}

export function goBack(fallback = 'landing') {
  const dest = previousScreen && previousScreen !== currentScreen ? previousScreen : fallback;
  showScreen(dest);
}
