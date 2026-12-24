import hashlib
import hmac
import logging
import os
import secrets
import json
import math
import re
import sqlite3
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("DATABASE_PATH") or os.environ.get("DATABASE_URL", os.path.join(BASE_DIR, "econquest.db"))
if DB_PATH.startswith("sqlite:///"):
    DB_PATH = DB_PATH[len("sqlite:///"):]
STATIC_DIR = BASE_DIR
# Výchozí: žádné cross-origin požadavky (frontend běží na stejné doméně).
CORS_ORIGINS = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
LOG_LEVEL = os.environ.get("LOG_LEVEL", "INFO").upper()
SESSION_MAX_AGE_HOURS = int(os.environ.get("SESSION_MAX_AGE_HOURS", "4"))
SECRET_KEY = os.environ.get("SECRET_KEY") or ""
_SECRET_FROM_ENV = bool(SECRET_KEY)
if not SECRET_KEY:
    SECRET_KEY = secrets.token_hex(32)
MAX_EVENTS_PER_GAME = int(os.environ.get("MAX_EVENTS_PER_GAME", "400"))
NICKNAME_RE = re.compile(r"^[\w À-ž .,'!?+\-]{1,24}$")
VALID_MODES = {"maturant", "student", "employee"}

logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s %(levelname)s request_id=%(request_id)s %(message)s",
)
logger = logging.getLogger("econquest")


class RequestIdFilter(logging.Filter):
    """Injects a request_id into log records when one is available."""

    def filter(self, record: logging.LogRecord) -> bool:
        if not hasattr(record, "request_id"):
            record.request_id = "-"
        return True


logger.addFilter(RequestIdFilter())
if not _SECRET_FROM_ENV:
    logger.warning("SECRET_KEY není nastaven: po restartu serveru přestanou platit rozehrané hry.")


# --------------------------------------------------------------------------- #
# Povolené změny skóre (odvozené z obsahu hry v data/*.json)
# --------------------------------------------------------------------------- #

def _load_json(name: str):
    with open(os.path.join(BASE_DIR, "data", f"{name}.json"), encoding="utf-8") as fh:
        return json.load(fh)


def _choice_deltas(item: dict) -> set[int]:
    out = {int(item.get("coins", 0) or 0)}
    rnd = item.get("random")
    if isinstance(rnd, dict):
        out |= {int(rnd.get("win", 0)), int(rnd.get("lose", 0))}
    return out


def build_allowed_deltas() -> dict[str, set[int]]:
    """Pro každý typ události vrátí množinu povolených coins_delta.

    Klient pořád hlásí delty sám, ale server přijme jen hodnoty, které
    mohou ve hře skutečně nastat. Nula je povolená vždy (štít).
    """
    rules = _load_json("rules")
    quizzes = _load_json("quizzes")
    rewards = {int(q["reward"]) for q in quizzes}
    retry = {max(1, math.ceil(r * rules["retry"]["rewardFactor"])) for r in rewards}
    infl = rules["inflation"]["add"]
    shop = set()
    for item in rules["shop"].values():
        shop |= {-item["price"], -(item["price"] + infl)}

    def from_cards(name: str, nested: bool) -> set[int]:
        vals: set[int] = set()
        for card in _load_json(name):
            if nested:
                for ch in card.get("choices", []):
                    vals |= _choice_deltas(ch)
            else:
                vals |= _choice_deltas(card)
        return vals

    allowed = {
        "quiz_answer": rewards | retry,
        "library": {rules["library"]["reward"]},
        "streak_bonus": {rules["streak"]["bonus"]},
        "lifeline_5050": {-rules["lifelines"]["fifty"]},
        "lifeline_swap": {-rules["lifelines"]["swap"]},
        "shop_buy": shop,
        "checkpoint": {rules["checkpointCoins"]},
        "rest": {rules["restCoins"]},
        "finish_bonus": set(rules["finishBonus"]),
        "rescue": {rules["rescue"]},
        "culprit": {rules["culpritBonus"]},
        "job": set(rules["job"]["pay"]),
        "fork": {-rules["fork"]["fastPenalty"], rules["fork"]["scenicCoins"]},
        "auction": set(range(-100, 1)),
        "event": from_cards("events", True),
        "invest": from_cards("investments", True),
        "chance": from_cards("chances", False),
    }
    for vals in allowed.values():
        vals.add(0)
    return allowed


ALLOWED_DELTAS = build_allowed_deltas()


# --------------------------------------------------------------------------- #
# Security helpers
# --------------------------------------------------------------------------- #

def _hash_token(token: str) -> str:
    """Return a stable SHA-256 hash of a raw session token."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def generate_session_token(game_id: str) -> str:
    """Generate a URL-safe random session token tied to a game_id."""
    random_component = secrets.token_urlsafe(32)
    signature = hmac.new(
        SECRET_KEY.encode("utf-8"),
        f"{game_id}:{random_component}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:16]
    return f"{game_id}:{random_component}:{signature}"


def verify_session_token(game_id: str, token: str) -> bool:
    """Verify that token is well-formed and signature matches game_id."""
    try:
        parts = token.split(":")
        if len(parts) != 3 or parts[0] != game_id:
            return False
        random_component, signature = parts[1], parts[2]
        expected = hmac.new(
            SECRET_KEY.encode("utf-8"),
            f"{game_id}:{random_component}".encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()[:16]
        return hmac.compare_digest(signature, expected)
    except Exception:
        return False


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
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS players (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nickname TEXT NOT NULL,
                school TEXT DEFAULT '',
                class_name TEXT DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS games (
                id TEXT PRIMARY KEY,
                player_id INTEGER REFERENCES players(id),
                status TEXT DEFAULT 'active',
                final_score INTEGER DEFAULT 0,
                eco_coins INTEGER DEFAULT 10,
                turns_played INTEGER DEFAULT 0,
                max_streak INTEGER DEFAULT 0,
                session_token_hash TEXT,
                verified INTEGER DEFAULT 1,
                started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                finished_at TIMESTAMP
            )
        """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS game_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
                event TEXT NOT NULL,
                tile INTEGER,
                correct INTEGER,
                coins_delta INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """
        )
        cols = {r[1] for r in conn.execute("PRAGMA table_info(games)").fetchall()}
        if "mode" not in cols:
            conn.execute("ALTER TABLE games ADD COLUMN mode TEXT DEFAULT 'maturant'")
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

limiter = Limiter(key_func=get_remote_address, storage_uri=os.getenv("RATE_LIMIT_STORAGE", "memory://"))
app = FastAPI(title="EconQuest API", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_id_middleware(request: Request, call_next):
    """Attach a unique request id to the request and to log records."""
    request_id = request.headers.get("x-request-id") or secrets.token_hex(8)
    request.state.request_id = request_id
    old_factory = logging.getLogRecordFactory()

    def record_factory(*args, **kwargs):
        record = old_factory(*args, **kwargs)
        record.request_id = request_id
        return record

    logging.setLogRecordFactory(record_factory)
    response = await call_next(request)
    response.headers["x-request-id"] = request_id
    logger.info("%s %s %s", request.method, request.url.path, response.status_code)
    return response


# --------------------------------------------------------------------------- #
# Pydantic models
# --------------------------------------------------------------------------- #

class RegisterBody(BaseModel):
    nickname: str
    school: str = ""
    class_name: str = ""


class GameStartBody(BaseModel):
    player_id: int
    mode: str = "maturant"


class GameLogBody(BaseModel):
    game_id: str
    session_token: str
    event: str
    tile: Optional[int] = None
    correct: Optional[bool] = None
    coins_delta: int = 0


class GameFinishBody(BaseModel):
    game_id: str
    session_token: str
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
    if period == "year":
        cutoff = (datetime.utcnow() - timedelta(days=365)).isoformat()
        return f" AND {ts_column} >= '{cutoff}'"
    if period == "month":
        cutoff = (datetime.utcnow() - timedelta(days=30)).isoformat()
        return f" AND {ts_column} >= '{cutoff}'"
    return ""


def _compute_expected_stats(events) -> tuple[int, int]:
    """Replay event log and compute expected score and max streak.

    The expected final score is 10 (starting coins) plus the sum of all
    coins_delta values. The expected max streak is the longest run of
    consecutive quiz_answer events marked correct.
    """
    score = 10
    streak = 0
    max_streak = 0
    for ev in events:
        score += int(ev["coins_delta"] or 0)
        if ev["event"] in ("quiz_answer", "library") and ev["correct"]:
            streak += 1
            max_streak = max(max_streak, streak)
        elif ev["event"] == "quiz_answer" and ev["correct"] is False:
            streak = 0
    return score, max_streak


def _parse_iso(ts: Optional[str]) -> Optional[datetime]:
    if not ts:
        return None
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError:
        return None


# --------------------------------------------------------------------------- #
# Endpoints
# --------------------------------------------------------------------------- #

@app.post("/api/register")
@limiter.limit("5/minute")
def register_player(request: Request, body: RegisterBody):
    if not body.nickname.strip():
        logger.warning("register rejected: empty nickname")
        raise HTTPException(status_code=400, detail="Nickname cannot be empty")
    if not NICKNAME_RE.match(body.nickname.strip()):
        logger.warning("register rejected: invalid nickname characters")
        raise HTTPException(status_code=400, detail="Nickname contains forbidden characters")
    if len(body.school) > 32 or len(body.class_name) > 32:
        raise HTTPException(status_code=400, detail="Field too long")
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO players (nickname, school, class_name) VALUES (?, ?, ?)",
            (body.nickname.strip(), body.school.strip(), body.class_name.strip()),
        )
        conn.commit()
        player_id = cur.lastrowid
    logger.info("registered player_id=%s nickname=%s", player_id, body.nickname.strip())
    return {"player_id": player_id, "nickname": body.nickname.strip()}


@app.post("/api/game/start")
@limiter.limit("10/minute")
def start_game(request: Request, body: GameStartBody):
    with get_db() as conn:
        player = conn.execute(
            "SELECT id FROM players WHERE id = ?", (body.player_id,)
        ).fetchone()
        if not player:
            logger.warning("game start rejected: player not found player_id=%s", body.player_id)
            raise HTTPException(status_code=404, detail="Player not found")
        game_id = str(uuid.uuid4())
        session_token = generate_session_token(game_id)
        token_hash = _hash_token(session_token)
        conn.execute(
            """
            INSERT INTO games (id, player_id, session_token_hash, mode)
            VALUES (?, ?, ?, ?)
            """,
            (game_id, body.player_id, token_hash, body.mode if body.mode in VALID_MODES else "maturant"),
        )
        conn.commit()
    logger.info("game started game_id=%s player_id=%s", game_id, body.player_id)
    return {"game_id": game_id, "session_token": session_token}


@app.post("/api/game/log")
@limiter.limit("60/minute")
def log_game_event(request: Request, body: GameLogBody):
    with get_db() as conn:
        game = conn.execute(
            "SELECT id, session_token_hash, status, started_at FROM games WHERE id = ?",
            (body.game_id,),
        ).fetchone()
        if not game:
            logger.warning("log rejected: game not found game_id=%s", body.game_id)
            raise HTTPException(status_code=404, detail="Game not found")
        if game["status"] != "active":
            logger.warning("log rejected: game not active game_id=%s", body.game_id)
            raise HTTPException(status_code=409, detail="Game is not active")
        if not verify_session_token(body.game_id, body.session_token):
            logger.warning("log rejected: invalid token game_id=%s", body.game_id)
            raise HTTPException(status_code=403, detail="Invalid session token")
        if _hash_token(body.session_token) != game["session_token_hash"]:
            logger.warning("log rejected: token mismatch game_id=%s", body.game_id)
            raise HTTPException(status_code=403, detail="Token does not match game")
        allowed = ALLOWED_DELTAS.get(body.event)
        if allowed is None:
            logger.warning("log rejected: unknown event %s game_id=%s", body.event, body.game_id)
            raise HTTPException(status_code=422, detail="Unknown event type")
        if body.coins_delta not in allowed:
            logger.warning("log rejected: impossible delta %s for %s game_id=%s", body.coins_delta, body.event, body.game_id)
            raise HTTPException(status_code=422, detail="Impossible coins_delta for this event")
        count = conn.execute("SELECT COUNT(*) AS c FROM game_events WHERE game_id = ?", (body.game_id,)).fetchone()["c"]
        if count >= MAX_EVENTS_PER_GAME:
            raise HTTPException(status_code=429, detail="Too many events for one game")
        conn.execute(
            """
            INSERT INTO game_events (game_id, event, tile, correct, coins_delta)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                body.game_id,
                body.event,
                body.tile,
                int(body.correct) if body.correct is not None else None,
                body.coins_delta,
            ),
        )
        conn.commit()
    logger.debug("logged event game_id=%s event=%s", body.game_id, body.event)
    return {"ok": True}


@app.post("/api/game/finish")
@limiter.limit("5/minute")
def finish_game(request: Request, body: GameFinishBody):
    now = datetime.utcnow()
    now_iso = now.isoformat()
    with get_db() as conn:
        game = conn.execute(
            "SELECT id, player_id, status, session_token_hash, started_at FROM games WHERE id = ?",
            (body.game_id,),
        ).fetchone()
        if not game:
            logger.warning("finish rejected: game not found game_id=%s", body.game_id)
            raise HTTPException(status_code=404, detail="Game not found")
        if game["status"] == "finished":
            logger.warning("finish rejected: game already finished game_id=%s", body.game_id)
            raise HTTPException(status_code=409, detail="Game already finished")
        if not verify_session_token(body.game_id, body.session_token):
            logger.warning("finish rejected: invalid token game_id=%s", body.game_id)
            raise HTTPException(status_code=403, detail="Invalid session token")
        if _hash_token(body.session_token) != game["session_token_hash"]:
            logger.warning("finish rejected: token mismatch game_id=%s", body.game_id)
            raise HTTPException(status_code=403, detail="Token does not match game")

        started_at = _parse_iso(game["started_at"])
        if started_at is None or (now - started_at) > timedelta(hours=SESSION_MAX_AGE_HOURS):
            logger.warning("finish rejected: session expired game_id=%s", body.game_id)
            raise HTTPException(status_code=403, detail="Game session expired")

        # Replay event log to compute expected stats.
        events = conn.execute(
            "SELECT event, correct, coins_delta FROM game_events WHERE game_id = ? ORDER BY id",
            (body.game_id,),
        ).fetchall()
        expected_score, expected_max_streak = _compute_expected_stats(events)
        verified = (
            body.final_score == expected_score and body.max_streak == expected_max_streak
        )

        conn.execute(
            """
            UPDATE games SET
                status = 'finished',
                final_score = ?,
                eco_coins = ?,
                turns_played = ?,
                max_streak = ?,
                verified = ?,
                finished_at = ?
            WHERE id = ?
            """,
            (
                body.final_score,
                body.eco_coins,
                body.turns_played,
                body.max_streak,
                int(verified),
                now_iso,
                body.game_id,
            ),
        )
        conn.commit()

        rank_row = conn.execute(
            """
            SELECT COUNT(*) as cnt
            FROM games
            WHERE status = 'finished' AND verified = 1 AND final_score > ?
            """,
            (body.final_score,),
        ).fetchone()
        rank = rank_row["cnt"] + 1

        total_row = conn.execute(
            "SELECT COUNT(*) as cnt FROM games WHERE status = 'finished' AND verified = 1"
        ).fetchone()
        total_players = total_row["cnt"]

    logger.info(
        "game finished game_id=%s verified=%s expected_score=%s claimed_score=%s",
        body.game_id,
        verified,
        expected_score,
        body.final_score,
    )
    return {
        "rank": rank,
        "total_players": total_players,
        "verified": verified,
        "expected_score": expected_score,
        "expected_max_streak": expected_max_streak,
    }


@app.get("/api/leaderboard")
@limiter.limit("30/minute")
def leaderboard(
    request: Request,
    limit: int = Query(50, ge=1, le=500),
    period: str = Query("all", pattern="^(all|week|month|year)$"),
    mode: str = Query("", pattern="^(|maturant|student|employee)$"),
):
    pc = period_clause(period)
    mc = " AND g.mode = ?" if mode else ""
    sql = f"""
        SELECT
            g.mode,
            p.nickname,
            p.school,
            p.class_name,
            g.final_score,
            g.turns_played,
            g.max_streak,
            g.finished_at
        FROM games g
        JOIN players p ON p.id = g.player_id
        WHERE g.status = 'finished' AND g.verified = 1
        {pc}{mc}
        ORDER BY g.final_score DESC, g.turns_played ASC
        LIMIT ?
    """
    with get_db() as conn:
        rows = conn.execute(sql, ((mode, limit) if mode else (limit,))).fetchall()

    result = []
    for i, row in enumerate(rows, start=1):
        result.append(
            {
                "rank": i,
                "nickname": row["nickname"],
                "mode": row["mode"],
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
@limiter.limit("30/minute")
def leaderboard_classes(
    request: Request,
    limit: int = Query(50, ge=1, le=500),
    period: str = Query("all", pattern="^(all|week|month|year)$"),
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
        WHERE g.status = 'finished' AND g.verified = 1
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
@limiter.limit("30/minute")
def leaderboard_schools(
    request: Request,
    limit: int = Query(50, ge=1, le=500),
    period: str = Query("all", pattern="^(all|week|month|year)$"),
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
        WHERE g.status = 'finished' AND g.verified = 1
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
@limiter.limit("30/minute")
def stats(request: Request):
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_games,
                COUNT(DISTINCT player_id) AS total_players,
                COALESCE(AVG(final_score), 0) AS avg_score,
                COALESCE(MAX(final_score), 0) AS top_score
            FROM games
            WHERE status = 'finished' AND verified = 1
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

@app.get("/", include_in_schema=False)
def serve_index():
    return FileResponse(f"{STATIC_DIR}/index.html")


app.mount("/static", StaticFiles(directory=f"{STATIC_DIR}/static"), name="static")
app.mount("/data", StaticFiles(directory=f"{STATIC_DIR}/data"), name="data")
app.mount("/images", StaticFiles(directory=f"{STATIC_DIR}/images"), name="images")


@app.get("/{filename:path}", include_in_schema=False)
def serve_root_files(filename: str):
    """Serve only specific root-level files (index.html, manifest.json, etc.)."""
    allowed = {"index.html", "manifest.json", "sw.js"}
    if filename in allowed and os.path.isfile(f"{STATIC_DIR}/{filename}"):
        return FileResponse(f"{STATIC_DIR}/{filename}")
    raise HTTPException(status_code=404)
