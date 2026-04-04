import sqlite3
import uuid
from datetime import datetime, timedelta
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional

import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "econquest.db")
STATIC_DIR = BASE_DIR


# --------------------------------------------------------------------------- #
# Database helpers
# --------------------------------------------------------------------------- #

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS players (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nickname TEXT NOT NULL,
                school TEXT DEFAULT '',
                class_name TEXT DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS games (
                id TEXT PRIMARY KEY,
                player_id INTEGER REFERENCES players(id),
                status TEXT DEFAULT 'active',
                final_score INTEGER DEFAULT 0,
                eco_coins INTEGER DEFAULT 10,
                turns_played INTEGER DEFAULT 0,
                max_streak INTEGER DEFAULT 0,
                started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                finished_at TIMESTAMP
            )
        """)
        conn.commit()


# --------------------------------------------------------------------------- #
# Lifespan
# --------------------------------------------------------------------------- #

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


# --------------------------------------------------------------------------- #
# App
# --------------------------------------------------------------------------- #

app = FastAPI(title="EconQuest API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------------------------------- #
# Pydantic models
# --------------------------------------------------------------------------- #

class RegisterBody(BaseModel):
    nickname: str
    school: str = ""
    class_name: str = ""


class GameStartBody(BaseModel):
    player_id: int


class GameFinishBody(BaseModel):
    game_id: str
    final_score: int
    eco_coins: int
    turns_played: int
    max_streak: int


# --------------------------------------------------------------------------- #
# Utility
# --------------------------------------------------------------------------- #

def period_clause(period: str, ts_column: str = "g.finished_at") -> str:
    """Return a SQL WHERE fragment for the requested time period."""
    if period == "week":
        cutoff = (datetime.utcnow() - timedelta(days=7)).isoformat()
        return f" AND {ts_column} >= '{cutoff}'"
    if period == "month":
        cutoff = (datetime.utcnow() - timedelta(days=30)).isoformat()
        return f" AND {ts_column} >= '{cutoff}'"
    return ""


# --------------------------------------------------------------------------- #
# Endpoints
# --------------------------------------------------------------------------- #

@app.post("/api/register")
def register_player(body: RegisterBody):
    if not body.nickname.strip():
        raise HTTPException(status_code=400, detail="Nickname cannot be empty")
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO players (nickname, school, class_name) VALUES (?, ?, ?)",
            (body.nickname.strip(), body.school.strip(), body.class_name.strip()),
        )
        conn.commit()
        player_id = cur.lastrowid
    return {"player_id": player_id, "nickname": body.nickname.strip()}


@app.post("/api/game/start")
def start_game(body: GameStartBody):
    with get_db() as conn:
        player = conn.execute(
            "SELECT id FROM players WHERE id = ?", (body.player_id,)
        ).fetchone()
        if not player:
            raise HTTPException(status_code=404, detail="Player not found")
        game_id = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO games (id, player_id) VALUES (?, ?)",
            (game_id, body.player_id),
        )
        conn.commit()
    return {"game_id": game_id}


@app.post("/api/game/finish")
def finish_game(body: GameFinishBody):
    now = datetime.utcnow().isoformat()
    with get_db() as conn:
        game = conn.execute(
            "SELECT id, player_id FROM games WHERE id = ?", (body.game_id,)
        ).fetchone()
        if not game:
            raise HTTPException(status_code=404, detail="Game not found")

        conn.execute(
            """
            UPDATE games SET
                status = 'finished',
                final_score = ?,
                eco_coins = ?,
                turns_played = ?,
                max_streak = ?,
                finished_at = ?
            WHERE id = ?
            """,
            (
                body.final_score,
                body.eco_coins,
                body.turns_played,
                body.max_streak,
                now,
                body.game_id,
            ),
        )
        conn.commit()

        # Rank: count of finished games with a strictly higher score + 1
        rank_row = conn.execute(
            """
            SELECT COUNT(*) as cnt
            FROM games
            WHERE status = 'finished' AND final_score > ?
            """,
            (body.final_score,),
        ).fetchone()
        rank = rank_row["cnt"] + 1

        total_row = conn.execute(
            "SELECT COUNT(*) as cnt FROM games WHERE status = 'finished'"
        ).fetchone()
        total_players = total_row["cnt"]

    return {"rank": rank, "total_players": total_players}


@app.get("/api/leaderboard")
def leaderboard(
    limit: int = Query(50, ge=1, le=500),
    period: str = Query("all", pattern="^(all|week|month)$"),
):
    pc = period_clause(period)
    sql = f"""
        SELECT
            p.nickname,
            p.school,
            p.class_name,
            g.final_score,
            g.turns_played,
            g.max_streak,
            g.finished_at
        FROM games g
        JOIN players p ON p.id = g.player_id
        WHERE g.status = 'finished'
        {pc}
        ORDER BY g.final_score DESC, g.turns_played ASC
        LIMIT ?
    """
    with get_db() as conn:
        rows = conn.execute(sql, (limit,)).fetchall()

    result = []
    for i, row in enumerate(rows, start=1):
        result.append(
            {
                "rank": i,
                "nickname": row["nickname"],
                "school": row["school"],
                "class_name": row["class_name"],
                "final_score": row["final_score"],
                "turns_played": row["turns_played"],
                "max_streak": row["max_streak"],
                "finished_at": row["finished_at"],
            }
        )
    return {"leaderboard": result}


@app.get("/api/leaderboard/classes")
def leaderboard_classes(
    limit: int = Query(50, ge=1, le=500),
    period: str = Query("all", pattern="^(all|week|month)$"),
):
    pc = period_clause(period)
    sql = f"""
        SELECT
            p.school,
            p.class_name,
            AVG(g.final_score) AS avg_score,
            COUNT(DISTINCT p.id) AS players_count,
            MAX(g.final_score) AS best_score
        FROM games g
        JOIN players p ON p.id = g.player_id
        WHERE g.status = 'finished'
        {pc}
        GROUP BY p.school, p.class_name
        HAVING COUNT(DISTINCT p.id) >= 2
        ORDER BY avg_score DESC
        LIMIT ?
    """
    with get_db() as conn:
        rows = conn.execute(sql, (limit,)).fetchall()

    result = []
    for i, row in enumerate(rows, start=1):
        result.append(
            {
                "rank": i,
                "school": row["school"],
                "class_name": row["class_name"],
                "avg_score": round(row["avg_score"], 2),
                "players_count": row["players_count"],
                "best_score": row["best_score"],
            }
        )
    return {"classes": result}


@app.get("/api/leaderboard/schools")
def leaderboard_schools(
    limit: int = Query(50, ge=1, le=500),
    period: str = Query("all", pattern="^(all|week|month)$"),
):
    pc = period_clause(period)
    sql = f"""
        SELECT
            p.school,
            AVG(g.final_score) AS avg_score,
            COUNT(DISTINCT p.id) AS players_count,
            MAX(g.final_score) AS best_score
        FROM games g
        JOIN players p ON p.id = g.player_id
        WHERE g.status = 'finished'
        {pc}
        GROUP BY p.school
        HAVING COUNT(DISTINCT p.id) >= 2
        ORDER BY avg_score DESC
        LIMIT ?
    """
    with get_db() as conn:
        rows = conn.execute(sql, (limit,)).fetchall()

    result = []
    for i, row in enumerate(rows, start=1):
        result.append(
            {
                "rank": i,
                "school": row["school"],
                "avg_score": round(row["avg_score"], 2),
                "players_count": row["players_count"],
                "best_score": row["best_score"],
            }
        )
    return {"schools": result}


@app.get("/api/stats")
def stats():
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_games,
                COUNT(DISTINCT player_id) AS total_players,
                COALESCE(AVG(final_score), 0) AS avg_score,
                COALESCE(MAX(final_score), 0) AS top_score
            FROM games
            WHERE status = 'finished'
            """
        ).fetchone()
    return {
        "total_games": row["total_games"],
        "total_players": row["total_players"],
        "avg_score": round(row["avg_score"], 2),
        "top_score": row["top_score"],
    }


# --------------------------------------------------------------------------- #
# Static files — MUST be mounted after all API routes
# --------------------------------------------------------------------------- #

# Serve index.html at "/"
@app.get("/", include_in_schema=False)
def serve_index():
    return FileResponse(f"{STATIC_DIR}/index.html")

app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
