/* ============================================================
   ECONQUEST v4 — Game Data Loader
   Loads all static game content from data/*.json with a
   simple in-memory cache.  Consumers import the named exports
   and call `loadGameData()` exactly once before starting the
   application.
   ============================================================ */

// --- avatar / colour constants (kept inline, rarely changed) ----------------
export const AVATARS = ['😎','🤓','🚀','🐱','🦁','🐼','🐸','🦄','🌟','🍕','🎮','📚','🎨','⚽','🎸','🔬'];

export const PLAYER_COLORS = [
  '#0000DC','#FF2D55','#34C759','#FF9500',
  '#AF52DE','#5856D6','#FF3B30','#5AC8FA'
];

// --- data populated by loadGameData() ---------------------------------------
export let checkpoints = {};
export let tileTypes = [];
export let tilePositions = [];
export let tileEmojis = {};
export let events = [];
export let quizzes = [];
export let investments = [];
export let chances = [];
export let restTiles = [];
export let story = {};
export let rules = {};

let loaded = false;

import { CONFIG } from './config.js';

const DATA_BASE = './data';

/**
 * Fetch a JSON data file.  Uses sessionStorage as a lightweight
 * cache so the game works offline after the first load.
 */
async function fetchData(name) {
  const cacheKey = `econquest:data:${CONFIG.dataVersion}:${name}`;
  const cached = sessionStorage.getItem(cacheKey);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (e) {
      sessionStorage.removeItem(cacheKey);
    }
  }

  const response = await fetch(`${DATA_BASE}/${name}.json`);
  if (!response.ok) {
    throw new Error(`Failed to load ${name}.json: ${response.status} ${response.statusText}`);
  }
  const data = await response.json();
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(data));
  } catch (e) {
    // Ignore quota errors.
  }
  return data;
}

/**
 * Load all game data.  Safe to call multiple times; subsequent
 * calls return the cached result.
 */
export async function loadGameData() {
  if (loaded) return;

  const [
    checkpointsRaw,
    tilesRaw,
    eventsRaw,
    quizzesRaw,
    investmentsRaw,
    chancesRaw,
    restRaw,
    storyRaw,
    rulesRaw
  ] = await Promise.all([
    fetchData('checkpoints'),
    fetchData('tiles'),
    fetchData('events'),
    fetchData('quizzes'),
    fetchData('investments'),
    fetchData('chances'),
    fetchData('rest-tiles'),
    fetchData('story'),
    fetchData('rules')
  ]);

  checkpoints = checkpointsRaw || {};

  tileTypes = tilesRaw.tileTypes || [];
  tilePositions = tilesRaw.tilePositions || [];
  tileEmojis = tilesRaw.tileEmojis || {};

  events = eventsRaw || [];
  quizzes = quizzesRaw || [];
  investments = investmentsRaw || [];
  chances = chancesRaw || [];
  restTiles = restRaw || [];
  story = storyRaw || {};
  rules = rulesRaw || {};

  loaded = true;
}

/** True once all data has been loaded successfully. */
export function isGameDataLoaded() {
  return loaded;
}

/** Reset the in-memory cache (useful for tests / hot reload). */
export function resetGameData() {
  loaded = false;
  checkpoints = {};
  tileTypes = [];
  tilePositions = [];
  tileEmojis = {};
  events = [];
  quizzes = [];
  investments = [];
  chances = [];
  restTiles = [];
}
