/* ============================================================
   ECONQUEST v4 — API Client
   ============================================================ */

const API_BASE = window.location.hostname === 'localhost' ? 'http://localhost:8000/api' : '/api';

export async function registerPlayer(name, school, avatar, color, coins, tile) {
  try {
    const res = await fetch(`${API_BASE}/players`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({name, school, avatar, color, coins, tile})
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch(err) {
    console.warn('registerPlayer failed:', err);
    return {ok:false, error:err.message};
  }
}

export async function finishGame(players) {
  try {
    const res = await fetch(`${API_BASE}/games/finish`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({players, finished_at: new Date().toISOString()})
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch(err) {
    console.warn('finishGame failed:', err);
    return {ok:false, error:err.message};
  }
}
