/* ============================================================
   ECONQUEST v4 — Story Engine
   Zobrazuje příběhové texty z data/story.json.
   Editovatelné bez změny kódu — jen uprav story.json.
   ============================================================ */

import { story, rules } from './game-data.js';

/** Vrátí variantu klíče pro režim (např. title_student), jinak výchozí. */
function v(key, mode) {
  return story?.[`${key}_${mode}`] ?? story?.[key];
}

let currentChapter = -1;

export function resetStory() {
  currentChapter = -1;
}

/** Vrátí náhodnou hlášku pro daný typ políčka. */
export function getTileMessage(tileType) {
  if (!story?.tile_messages?.[tileType]) return null;
  const msgs = story.tile_messages[tileType];
  if (!Array.isArray(msgs) || msgs.length === 0) return null;
  return msgs[Math.floor(Math.random() * msgs.length)];
}

/** Vrátí hlášku pro pass-phone obrazovku. @NAME@ se nahradí jménem. */
export function getPassPhoneMessage(playerName) {
  if (!story?.pass_phone_messages?.length) return `Na tahu: ${playerName}`;
  const msg = story.pass_phone_messages[Math.floor(Math.random() * story.pass_phone_messages.length)];
  return msg.replace('@NAME@', playerName);
}

/** Vrátí hlášku pro streak (série správných odpovědí). */
export function getStreakMessage(streakCount, mode = 'maturant') {
  const msgs = v('streak_messages', mode);
  return msgs?.[String(streakCount)] || null;
}

/** Vrátí varování při nízkém počtu mincí. */
export function getLowCoinsWarning(currentCoins) {
  if (!story?.low_coins_warning) return null;
  if (currentCoins > story.low_coins_warning.threshold) return null;
  const msgs = story.low_coins_warning.messages;
  if (!Array.isArray(msgs) || msgs.length === 0) return null;
  return msgs[Math.floor(Math.random() * msgs.length)];
}

/**
 * Zobrazí úvodní příběhovou zprávu jako modal před začátkem hry.
 * Vrací Promise který se resolvene po kliknutí na tlačítko.
 */
export function showStoryIntro(mode = 'maturant') {
  const intro = v('intro', mode);
  if (!intro) return Promise.resolve();

  const title = v('title', mode) || '';
  const subtitle = v('subtitle', mode) || '';
  const synopsis = v('synopsis', mode) || '';
  const ctaLabel = { employee: '☕ Zahájit pracovní den', student: '🕵️ Převzít vyšetřování' }[mode] || '🚋 Vyrazit do Brna';

  const html = `
    <div class="modal-body story-intro">
      <div class="story-narrator">${intro.narrator || ''}</div>
      <div class="story-title">${title}</div>
      <div class="story-subtitle">${subtitle}</div>
      <div class="story-text">${intro.text}</div>
      <div class="story-synopsis">${synopsis}</div>
      <button class="btn-cta" id="story-intro-continue">${ctaLabel}</button>
    </div>`;

  return new Promise(resolve => {
    const overlay = document.getElementById('modal-overlay');
    const card = document.getElementById('modal-card');
    if (!overlay || !card) { resolve(); return; }
    card.innerHTML = html;
    overlay.classList.add('show');

    const btn = document.getElementById('story-intro-continue');
    if (btn) {
      btn.addEventListener('click', () => {
        overlay.classList.remove('show');
        resolve();
      }, { once: true });
    } else {
      overlay.classList.remove('show');
      resolve();
    }
  });
}

/**
 * Zkontroluje zda hráč vstoupil do nové kapitoly.
 * Zavolat při dosažení checkpointu.
 * tileIndex = aktuální pozice hráče.
 * Vrací Promise který se resolvene po kliknutí na tlačítko (nebo okamžitě pokud žádná kapitola).
 */
export async function checkChapter(tileIndex, mode = 'maturant') {
  const chapters = v('chapters', mode);
  if (!chapters) return;

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const [min, max] = ch.checkpoint_range;
    if (tileIndex >= min && tileIndex <= max && i > currentChapter) {
      currentChapter = i;
      await showChapter(ch);
      return;
    }
  }
}

function showChapter(chapter) {
  const html = `
    <div class="modal-body story-chapter">
      <div class="story-chapter-name">📖 ${chapter.name}</div>
      <div class="story-chapter-tiles">${chapter.tiles_hint || ''}</div>
      <div class="story-chapter-narrative">${chapter.narrative}</div>
      <div class="story-chapter-clue">🔎 ${chapter.clue}</div>
      <button class="btn-cta" id="story-chapter-continue">Pokračovat →</button>
    </div>`;

  return new Promise(resolve => {
    const overlay = document.getElementById('modal-overlay');
    const card = document.getElementById('modal-card');
    if (!overlay || !card) { resolve(); return; }
    card.innerHTML = html;
    overlay.classList.add('show');

    const btn = document.getElementById('story-chapter-continue');
    if (btn) {
      btn.addEventListener('click', () => {
        overlay.classList.remove('show');
        resolve();
      }, { once: true });
    } else {
      overlay.classList.remove('show');
      resolve();
    }
  });
}

/**
 * Zobrazí finální příběh na endscreen.
 * rank = umístění hráče (1 = vítěz).
 */
export function showStoryFinale(rank, coins, mode = 'maturant') {
  const fin = v('finale', mode);
  if (!fin) return;
  const th = rules.endings || { good: 15, neutral: 8 };

  let endingText;
  if (rank === 1 && coins >= th.good) {
    endingText = fin.ending_good;
  } else if (coins >= th.neutral) {
    endingText = fin.ending_neutral;
  } else {
    endingText = fin.ending_bad;
  }

  const motivation = document.getElementById('end-motivation');
  if (motivation) {
    motivation.innerHTML = `
      <div class="story-finale-reveal">${fin.reveal_text}</div>
      <div class="story-finale-ending">${endingText}</div>
    `;
  }
}
