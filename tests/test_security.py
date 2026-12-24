import os
import sys
import tempfile

import pytest
from fastapi.testclient import TestClient

# Force a temporary database path so tests do not touch the project DB.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import api


@pytest.fixture(scope="function", autouse=True)
def fresh_api(monkeypatch):
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    monkeypatch.setenv("DATABASE_PATH", path)
    monkeypatch.setenv("RATE_LIMIT_STORAGE", "memory://")
    import importlib
    importlib.reload(api)
    api.init_db()
    yield path
    try:
        os.remove(path)
    except FileNotFoundError:
        pass


@pytest.fixture
def client():
    return TestClient(api.app)


def register(client, nickname="Alice", school="MUNI", class_name="1A"):
    return client.post("/api/register", json={"nickname": nickname, "school": school, "class_name": class_name})


def start_game(client, player_id):
    return client.post("/api/game/start", json={"player_id": player_id})


def log_event(client, game_id, token, event, tile=None, correct=None, coins_delta=0):
    return client.post(
        "/api/game/log",
        json={
            "game_id": game_id,
            "session_token": token,
            "event": event,
            "tile": tile,
            "correct": correct,
            "coins_delta": coins_delta,
        },
    )


def finish_game(client, game_id, token, final_score=10, eco_coins=10, turns_played=0, max_streak=0):
    return client.post(
        "/api/game/finish",
        json={
            "game_id": game_id,
            "session_token": token,
            "final_score": final_score,
            "eco_coins": eco_coins,
            "turns_played": turns_played,
            "max_streak": max_streak,
        },
    )


class TestRegistration:
    def test_register_player(self, client):
        res = register(client)
        assert res.status_code == 200
        data = res.json()
        assert data["player_id"] == 1
        assert data["nickname"] == "Alice"

    def test_register_empty_nickname(self, client):
        res = register(client, nickname="   ")
        assert res.status_code == 400


class TestGameSession:
    def test_start_game_returns_token(self, client):
        player = register(client).json()["player_id"]
        res = start_game(client, player)
        assert res.status_code == 200
        data = res.json()
        assert "game_id" in data
        assert "session_token" in data
        assert data["session_token"].startswith(data["game_id"])

    def test_start_game_unknown_player(self, client):
        res = start_game(client, 999)
        assert res.status_code == 404

    def test_finish_requires_token(self, client):
        player = register(client).json()["player_id"]
        game_id = start_game(client, player).json()["game_id"]
        res = client.post(
            "/api/game/finish",
            json={
                "game_id": game_id,
                "session_token": "bad-token",
                "final_score": 10,
                "eco_coins": 10,
                "turns_played": 0,
                "max_streak": 0,
            },
        )
        assert res.status_code == 403

    def test_finish_rejects_already_finished(self, client):
        player = register(client).json()["player_id"]
        start = start_game(client, player).json()
        finish_game(client, start["game_id"], start["session_token"])
        res = finish_game(client, start["game_id"], start["session_token"])
        assert res.status_code == 409


class TestEventLogging:
    def test_log_event_verified_finish(self, client):
        player = register(client).json()["player_id"]
        start = start_game(client, player).json()
        gid, token = start["game_id"], start["session_token"]
        assert log_event(client, gid, token, "quiz_answer", tile=5, correct=True, coins_delta=3).status_code == 200
        assert log_event(client, gid, token, "quiz_answer", tile=6, correct=True, coins_delta=2).status_code == 200
        res = finish_game(client, gid, token, final_score=15, max_streak=2)
        assert res.status_code == 200
        data = res.json()
        assert data["verified"] is True
        assert data["expected_score"] == 15
        assert data["expected_max_streak"] == 2

    def test_suspicious_score_flagged(self, client):
        player = register(client).json()["player_id"]
        start = start_game(client, player).json()
        gid, token = start["game_id"], start["session_token"]
        log_event(client, gid, token, "quiz_answer", tile=5, correct=True, coins_delta=3)
        res = finish_game(client, gid, token, final_score=99, max_streak=1)
        assert res.status_code == 200
        data = res.json()
        assert data["verified"] is False

    def test_log_without_token_fails(self, client):
        player = register(client).json()["player_id"]
        start = start_game(client, player).json()
        res = log_event(client, start["game_id"], "wrong-token", "quiz_answer", correct=True, coins_delta=1)
        assert res.status_code == 403


class TestLeaderboard:
    def test_suspicious_excluded_from_leaderboard(self, client):
        player = register(client).json()["player_id"]
        start = start_game(client, player).json()
        gid, token = start["game_id"], start["session_token"]
        log_event(client, gid, token, "quiz_answer", correct=True, coins_delta=3)
        finish_game(client, gid, token, final_score=99, max_streak=1)

        lb = client.get("/api/leaderboard").json()["leaderboard"]
        assert len(lb) == 0

        stats = client.get("/api/stats").json()
        assert stats["total_games"] == 0

    def test_verified_included_in_leaderboard(self, client):
        player = register(client).json()["player_id"]
        start = start_game(client, player).json()
        gid, token = start["game_id"], start["session_token"]
        log_event(client, gid, token, "quiz_answer", correct=True, coins_delta=3)
        finish_game(client, gid, token, final_score=13, max_streak=1)

        lb = client.get("/api/leaderboard").json()["leaderboard"]
        assert len(lb) == 1
        assert lb[0]["final_score"] == 13


class TestRateLimiting:
    def test_register_rate_limit(self, client):
        for i in range(6):
            res = register(client, nickname=f"User{i}")
        assert res.status_code == 429

    def test_start_game_rate_limit(self, client):
        player = register(client).json()["player_id"]
        for i in range(11):
            res = start_game(client, player)
        assert res.status_code == 429


class TestV5Hardening:
    def test_xss_nickname_rejected(self, client):
        res = register(client, nickname="<img src=x onerror=alert(1)>")
        assert res.status_code == 400

    def test_czech_nickname_allowed(self, client):
        assert register(client, nickname="Žofie Řeřichová").status_code == 200

    def _game(self, client):
        player = register(client).json()["player_id"]
        start = client.post("/api/game/start", json={"player_id": player, "mode": "student"}).json()
        return start["game_id"], start["session_token"]

    def test_impossible_delta_rejected(self, client):
        gid, token = self._game(client)
        assert log_event(client, gid, token, "quiz_answer", correct=True, coins_delta=999).status_code == 422

    def test_unknown_event_rejected(self, client):
        gid, token = self._game(client)
        assert log_event(client, gid, token, "cheat", coins_delta=1).status_code == 422

    def test_library_counts_into_streak(self, client):
        gid, token = self._game(client)
        log_event(client, gid, token, "quiz_answer", correct=True, coins_delta=4)
        log_event(client, gid, token, "library", correct=True, coins_delta=5)
        res = finish_game(client, gid, token, final_score=19, max_streak=2).json()
        assert res["verified"] is True

    def test_mode_filter_leaderboard(self, client):
        gid, token = self._game(client)
        finish_game(client, gid, token, final_score=10)
        assert len(client.get("/api/leaderboard?mode=student").json()["leaderboard"]) == 1
        assert len(client.get("/api/leaderboard?mode=maturant").json()["leaderboard"]) == 0
        assert client.get("/api/leaderboard?period=year").status_code == 200

    def test_all_content_deltas_allowed(self):
        """Každá hodnota z obsahu musí projít whitelistem (jinak by poctiví hráči byli odmítnuti)."""
        allowed = api.ALLOWED_DELTAS
        assert 0 in allowed["event"] and -3 in allowed["event"]
        assert all(q["reward"] in allowed["quiz_answer"] for q in api._load_json("quizzes"))
