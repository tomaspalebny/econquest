# ECONQUEST Code Review — T1/T2/T3

**Date:** 2026-06-23
**Reviewer:** review-worker
**Commits reviewed:** 57cb548 (initial), 62fb6c8 (T3 backend), ea51370 (mobile), 6ec7dcf (validate-content), 7b26ec6 (refactor)

---

## Summary

The refactoring, JSON extraction, and backend security work is largely successful. The code is well-structured, the API is secure, and the game loads without console errors. However, several bugs in the frontend JavaScript will prevent the game from working correctly end-to-end in certain scenarios.

**Verdict: CHANGES NEEDED** — 1 critical and 4 major issues must be fixed before deployment.

---

## Findings

### CRITICAL

#### C1 — Game stalls when player reaches finish tile
- **File:** `static/js/modal.js`, lines 52-56
- **Issue:** `handleTile()` returns early for the `'finish'` case. This skips the `nextTurn()` call on line 84. Without `nextTurn()`, `advancePlayerIndex()` never runs, so:
  - In single-player: `endGame()` is never triggered. The player reaches the finish but nothing happens.
  - In multiplayer: after one player finishes, the turn never passes to the next player. The game soft-locks.
- **Fix:** Replace `return;` with `break;` so execution falls through to `nextTurn()`.

---

### MAJOR

#### M1 — Leaderboard always shows empty
- **File:** `static/js/leaderboard.js`, lines 55, 58, 64-80
- **Issues:**
  1. Line 55: Fetches with `?tab=${lbTab}&period=${lbPeriod}` — the API only accepts `period` (`all|week|month`), not `tab`. The `tab` parameter is silently ignored.
  2. Line 58: Parses response as `data.players` — the API returns `data.leaderboard`.
  3. Lines 64-80: `renderLeaderboard` expects fields `name`, `avatar`, `games`, `score`, `coins` — the API returns fields `nickname`, `school`, `class_name`, `final_score`, `turns_played`, `max_streak`. None of the field names match.
- **Result:** The leaderboard screen will never show any data, even when valid scores exist in the database. This also means `static/js/api-client.js:82-91`'s `fetchLeaderboard()` function (which correctly uses `data.leaderboard`) is unused — the leaderboard screen bypasses it entirely.
- **Fix:** Use `api-client.js`'s `fetchLeaderboard()` or update `leaderboard.js:50-62` to match the API response schema (use `/api/leaderboard?period=${period}`, parse `data.leaderboard`, map `nickname→name`, `final_score→score`).

#### M2 — Final score sent to backend is incorrect
- **File:** `static/js/game-engine.js`, line 112
- **Issue:** `endGame()` calls `finishGameApi(p.gameId, p.sessionToken, p.apiId, p.coins + p.tile, p.coins, p.visited.size, 0)` where:
  - `finalScore = p.coins + p.tile` — `p.tile` is the tile index (0-63), not a score component. A player with 10 coins on tile 50 would claim score=60, but the server-side replay computes 10 + sum(coins_delta). The mismatched score means `verified=false`.
  - `max_streak = 0` (hardcoded) — The frontend never tracks quiz streaks, so all games report streak=0. The server-side replay computes the actual streak from event logs. When the actual streak > 0, `verified=false`.
- **Result:** Most games will be marked `verified=false` and excluded from the leaderboard, even when played legitimately. The score and streak mismatch defeats the purpose of T3's server-side verification.
- **Fix:** Compute `finalScore` as starting coins (10) + sum of all coins_delta from game events. Track `max_streak` in `quiz_answer` handler (increment on correct, reset on wrong).

#### M3 — Player token shows numeric index instead of emoji
- **File:** `static/js/board-renderer.js`, line 98
- **Issue:** `token.textContent = player.avatar` sets the token text to the numeric avatar index (e.g., "0", "5") instead of the corresponding emoji from `AVATARS`.
- **Fix:** Use `AVATARS[player.avatar]` instead of `player.avatar` for the text content.

#### M4 — Stale legacy file left in project root
- **File:** `game-data.js` (root level)
- **Issue:** Contains a TODO comment "move to static/js/ after T1 (index.html refactor) is complete". The refactoring is complete and `static/js/game-data.js` is the active module. This file is dead code.
- **Fix:** Delete `game-data.js` from the project root.

---

### MEDIUM

#### Me1 — Redundant `player_id` field in finish request
- **File:** `static/js/api-client.js`, lines 59-79
- **Issue:** `finishGame()` sends `player_id` in the JSON body. The `GameFinishBody` Pydantic model (`api.py:217-223`) does not have a `player_id` field. Pydantic silently ignores it, but it's unnecessary payload.
- **Fix:** Remove `player_id` from the request body.

#### Me2 — Redundant `tileIndex` field in checkpoints
- **File:** `data/checkpoints.json`
- **Issue:** Each checkpoint has a `tileIndex` field that mirrors the JSON key. The validator checks `tileIndex != int(key)` which passes, but having duplicate identifiers is fragile.
- **Fix:** Either remove the `tileIndex` field or use an array structure instead of an object keyed by stringified indices.

#### Me3 — Static files mount exposes entire project directory
- **File:** `api.py`, line 607
- **Issue:** `app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="root")` serves the entire project directory including `.git/`, `.env.example`, and other files that should not be publicly accessible. While `.git/` returns 404 on most servers, `.env.example` is accessible at `/.env.example`.
- **Fix:** Mount only the specific directories/files that should be public, or add a `StaticFiles` config with explicit file lists.

#### Me4 — SQL injection risk via f-string period clause
- **File:** `api.py`, lines 454, 467, 498, 509, 541, 550
- **Issue:** `period_clause()` returns a SQL fragment that is interpolated via f-string. While the `period` parameter is pattern-validated to `all|week|month`, this is defense-in-depth only. If validation fails or a new period is added incorrectly, SQL injection is possible.
- **Fix:** Use parameterized queries instead of f-string concatenation for SQL WHERE clauses.

#### Me5 — Rate limiting storage default is memory-only
- **File:** `api.py`, line 161
- **Issue:** `Limiter(storage_uri="memory://")` means rate limits reset on every server restart. For production, this should use Redis or another persistent store.
- **Fix:** Document in `.env.example` that `RATE_LIMIT_STORAGE=redis://...` should be used in production. Already partially addressed — `RATE_LIMIT_STORAGE` env var is read but the default is `memory://`.

---

### MINOR

#### Mi1 — Unused images in /images/
- **Source:** `scripts/validate-content.py` output
- **Issue:** ~20 image files not referenced by any content JSON (mostly .webp variants of location images, plus some unused content images like `black-friday.webp`, `blockchain-socks.webp`, `central-bank.webp`, `inflation-monster.webp`, `investor-student.webp`).
- **Fix:** Delete unused images or add them to content references.

#### Mi2 — checkpoints.json keyed by strings
- **File:** `data/checkpoints.json`
- **Issue:** Keys are strings (`"0"`, `"8"`, `"63"`). JavaScript property access `obj[0]` silently converts to `obj["0"]`, so it works, but this is implicit and confusing. A frontend developer reading the code might expect array-like access.

#### Mi3 — `game-engine.js:112` — `catch(() => {})` swallows all errors
- **File:** `static/js/game-engine.js`, line 112
- **Issue:** `.catch(() => {})` silently ignores all finish-game API errors. Failed leaderboard submissions are invisible to the user.
- **Fix:** Log errors with `console.warn()`.

#### Mi4 — `api.py:34` — `request_id` defaults to `-` before first request
- **Issue:** `RequestIdFilter` injects `request_id: "-"` for all non-request log records. This could be confusing during startup debugging.
- **Fix:** Use `"startup"` or keep the default but document it.

---

## Verification Summary

| Check | Result |
|---|---|
| index.html is minimal (link-only) | PASS — 232 lines, 4 CSS links, 1 module script |
| CSS split into 4 files | PASS — reset, screens, components, responsive |
| JS split into ES modules | PASS — 11 modules in static/js/ |
| HTML templates use `<template>` | PASS — 3 `<template>` elements |
| 7 JSON data files present | PASS — checkpoints, tiles, events, quizzes, investments, chances, rest-tiles |
| validate-content.py passes | PASS — all 7 files valid, all images referenced |
| pytest (13 tests) | PASS — 13/13 passing |
| Session token generation | PASS — HMAC-SHA256, 3-part format |
| Token verification | PASS — bad tokens rejected (403) |
| Score verification (cheat) | PASS — cheated score → verified=false |
| Score verification (legit) | PASS — matching score → verified=true |
| Rate limiting active | PASS — 429 on 6th registration, 11th game start |
| Double finish rejected | PASS — 409 on finished game |
| Unverified games excluded from leaderboard | PASS |
| Console errors | PASS — zero errors on page load |
| `.env.example` exists | PASS |
| Structured logging | PASS — request_id middleware |

---

## Recommendations

1. **Fix C1 immediately** — the finish tile bug breaks the core game loop.
2. **Fix M1-M4** before attempting any end-to-end testing with real players; without M1-M2 the leaderboard integration is non-functional.
3. **Add frontend streak tracking** — this is essential for T3's score verification to work correctly. Without it, essentially all games will be marked unverified.
4. **Add E2E tests** — the current test suite covers backend API alone. Add at least one test that simulates a full game: register → start → log events → finish → verify leaderboard inclusion.
5. **Consider a CI pipeline** — running `pytest` and `validate-content.py` on every push would prevent regressions.
6. **Use TypeScript or JSDoc** — the field name mismatches (M1, M3) would be caught by type checking.
