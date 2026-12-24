/* ============================================================
   ECONQUEST v5 — API Client (server + offline fallback)
   ============================================================ */

import { CONFIG } from './config.js';

const API_BASE = CONFIG.apiBase;
const FETCH_TIMEOUT = 3000;
const LOCAL_KEY = 'econquest:local-leaderboard:v1';

let backendAvailable = null; // null = neověřeno

async function fetchWithTimeout(url, options = {}, timeout = FETCH_TIMEOUT) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Zjistí jednou za běh, jestli je server dostupný. */
export async function isBackendAvailable() {
  if (CONFIG.backend === 'offline') return false;
  if (backendAvailable !== null) return backendAvailable;
  try {
    const res = await fetchWithTimeout(`${API_BASE}/stats`, {}, 1500);
    backendAvailable = res.ok;
  } catch {
    backendAvailable = CONFIG.backend === 'server' ? true : false;
  }
  return backendAvailable;
}

async function post(path, body) {
  if (!(await isBackendAvailable())) return { ok: false, offline: true };
  try {
    const res = await fetchWithTimeout(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`POST ${path} failed:`, err);
    return { ok: false, error: err.message };
  }
}

export const registerPlayer = (nickname, school, className = '') =>
  post('/register', { nickname, school, class_name: className });

export const startGameSession = (playerId, mode = 'maturant') =>
  post('/game/start', { player_id: playerId, mode });

export const logGameEvent = (gameId, sessionToken, event, tile, correct, coinsDelta) =>
  post('/game/log', { game_id: gameId, session_token: sessionToken, event, tile, correct, coins_delta: coinsDelta });

export const finishGame = (gameId, sessionToken, _playerId, finalScore, ecoCoins, turnsPlayed, maxStreak) =>
  post('/game/finish', {
    game_id: gameId, session_token: sessionToken, final_score: finalScore,
    eco_coins: ecoCoins, turns_played: turnsPlayed, max_streak: maxStreak
  });

/* ---------------- lokální žebříček (offline varianta) ---------------- */

function readLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch { return []; }
}

export function saveLocalResult(entry) {
  const list = readLocal();
  list.push({ ...entry, finished_at: new Date().toISOString() });
  list.sort((a, b) => b.final_score - a.final_score);
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, 200))); } catch { /* quota */ }
}

function localLeaderboard(period, limit) {
  const days = { week: 7, month: 30, year: 365 }[period];
  const cutoff = days ? Date.now() - days * 864e5 : 0;
  return readLocal().filter(e => Date.parse(e.finished_at) >= cutoff).slice(0, limit);
}

/** Vrací { rows, source: 'server' | 'local' }. */
export async function fetchLeaderboard(period = 'all', limit = 50, mode = '') {
  if (await isBackendAvailable()) {
    try {
      const q = new URLSearchParams({ period, limit: String(limit) });
      if (mode) q.set('mode', mode);
      const res = await fetchWithTimeout(`${API_BASE}/leaderboard?${q}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return { rows: data.leaderboard || [], source: 'server' };
    } catch (err) {
      console.warn('fetchLeaderboard failed:', err);
    }
  }
  const rows = localLeaderboard(period, limit).filter(r => !mode || r.mode === mode);
  return { rows, source: 'local' };
}
