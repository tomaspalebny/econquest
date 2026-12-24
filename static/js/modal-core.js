/* ============================================================
   ECONQUEST v5 — Modal core (zobrazení, zavření, tlačítka)
   ============================================================ */

let modalResolve = null;

/** Zobrazí HTML v modalu a vrátí Promise, která se splní při closeModal(). */
export function showModal(contentHtml) {
  const overlay = document.getElementById('modal-overlay');
  const card = document.getElementById('modal-card');
  if (!overlay || !card) return Promise.resolve();
  if (modalResolve) { const r = modalResolve; modalResolve = null; r(); }
  card.innerHTML = contentHtml;
  overlay.classList.add('show');
  card.scrollTop = 0;
  return new Promise(resolve => { modalResolve = resolve; });
}

export function closeModal(value) {
  document.getElementById('modal-overlay')?.classList.remove('show');
  if (modalResolve) { const r = modalResolve; modalResolve = null; r(value); }
}

/** Přidá „Pokračovat“ do .modal-body a zavře modal po kliknutí. */
export function attachContinueButton(label = 'Pokračovat →') {
  const body = document.querySelector('#modal-card .modal-body');
  if (!body) { setTimeout(closeModal, 1200); return; }
  if (body.querySelector('.btn-continue')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-continue';
  btn.textContent = label;
  btn.addEventListener('click', () => closeModal(), { once: true });
  body.appendChild(btn);
  btn.focus();
}

/** Zkratka: modal s jedním tlačítkem. */
export async function infoModal(html, label = 'Pokračovat →') {
  const done = showModal(`<div class="modal-body">${html}</div>`);
  attachContinueButton(label);
  return done;
}

/** Modal s volbami; vrací index zvolené možnosti. */
export function choiceModal(html, choices) {
  const done = showModal(`<div class="modal-body">${html}
    <div class="modal-choices">${choices.map((c, i) =>
      `<button type="button" class="btn-choice" data-idx="${i}">${c}</button>`).join('')}</div></div>`);
  document.querySelectorAll('#modal-card .btn-choice').forEach(btn => {
    btn.addEventListener('click', () => closeModal(Number(btn.dataset.idx)), { once: true });
  });
  return done;
}

export function setFeedback(el, text, positive) {
  if (!el) return;
  el.textContent = text;
  el.className = `modal-feedback ${positive ? 'positive' : 'negative'} show`;
}

export function disableAll(selector) {
  document.querySelectorAll(selector).forEach(b => { b.disabled = true; });
}

export const BADGES = {
  event: 'Událost', quiz: 'Kvíz', invest: 'Investice', chance: 'Šance', rest: 'Pauza',
  checkpoint: 'Checkpoint', shop: 'Výbava', retry: 'Opravák', library: 'Tajná knihovna',
  fork: 'Rozcestí', job: 'Brigáda', auction: 'Aukce', verdict: 'Verdikt'
};
export const badge = (type, cls = type) => `<span class="modal-badge ${cls}">${BADGES[type] || type}</span>`;
