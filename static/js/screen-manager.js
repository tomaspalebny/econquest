/* ============================================================
   ECONQUEST v4 — Screen Manager
   ============================================================ */

export function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active','fade-in'));
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active','fade-in');
  }
}
