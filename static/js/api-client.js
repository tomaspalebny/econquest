/* ============================================================
   ECONQUEST v4 — API Client
   ============================================================ */

const API_BASE = window.location.hostname === 'localhost' ? 'http://localhost:8000/api' : '/api';

export async function registerPlayer(nickname, school, className = '') {
  try {
    const res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({nickname, school, class_name: className})
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch(err) {
    console.warn('registerPlayer failed:', err);
    return {ok:false, error:err.message};
  }
}

export async function startGameSession(playerId) {
  try {
    const res = await fetch(`${API_BASE}/game/start`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({player_id: playerId})
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch(err) {
    console.warn('startGameSession failed:', err);
    return {ok:false, error:err.message};
  }
}

export async function logGameEvent(gameId, sessionToken, event, tile, correct, coinsDelta) {
  try {
    const res = await fetch(`${API_BASE}/game/log`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        game_id: gameId,
        session_token: sessionToken,
        event,
        tile,
        correct,
        coins_delta: coinsDelta
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch(err) {
    console.warn('logGameEvent failed:', err);
    return {ok:false, error:err.message};
  }
}

export async function finishGame(gameId, sessionToken, playerId, finalScore, ecoCoins, turnsPlayed, maxStreak) {
  try {
    const res = await fetch(`${API_BASE}/game/finish`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        game_id: gameId,
        session_token: sessionToken,
        player_id: playerId,
        final_score: finalScore,
        eco_coins: ecoCoins,
        turns_played: turnsPlayed,
        max_streak: maxStreak
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch(err) {
    console.warn('finishGame failed:', err);
    return {ok:false, error:err.message};
  }
}

export async function fetchLeaderboard(period = 'all', limit = 50) {
  try {
    const res = await fetch(`${API_BASE}/leaderboard?period=${period}&limit=${limit}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.leaderboard || [];
  } catch(err) {
    console.warn('fetchLeaderboard failed:', err);
    return [];
  }
}
