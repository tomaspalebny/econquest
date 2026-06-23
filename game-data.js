// game-data.js — async loader for EconQuest content JSON
// TODO: move to static/js/ after T1 (index.html refactor) is complete

let _contentCache = null;

const CONTENT_FILES = {
  checkpoints: './data/checkpoints.json',
  tiles: './data/tiles.json',
  events: './data/events.json',
  quizzes: './data/quizzes.json',
  investments: './data/investments.json',
  chances: './data/chances.json',
  restTiles: './data/rest-tiles.json',
};

async function loadGameContent() {
  if (_contentCache) return _contentCache;

  const entries = await Promise.all(
    Object.entries(CONTENT_FILES).map(async ([key, url]) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
      return [key, await res.json()];
    })
  );

  const content = Object.fromEntries(entries);

  // Normalize checkpoints object keyed by tileIndex for compatibility with existing code
  const checkpointsByIndex = {};
  for (const cp of content.checkpoints) {
    checkpointsByIndex[cp.tileIndex] = cp;
  }
  content.checkpoints = checkpointsByIndex;

  // Expose globals expected by the legacy inline script
  window.checkpoints = content.checkpoints;
  window.tileTypes = content.tiles.tileTypes;
  window.tilePositions = content.tiles.tilePositions;
  window.tileEmojis = content.tiles.tileEmojis;
  window.events = content.events;
  window.quizzes = content.quizzes;
  window.investments = content.investments;
  window.chances = content.chances;
  window.restTiles = content.restTiles;

  _contentCache = content;
  return content;
}
