# EconQuest — Session Log

## Session Log (2026-06-23, kanban refaktor + story engine)

### Commits
- 62fb6c8 — T3: backend authentication for leaderboard integrity
- ea51370 — mobile UX fixes (touch targets, viewport, PWA manifest)
- 6ec7dcf — validate-content.py image path validation
- 7b26ec6 — refactor: split monolithic index.html into modules, extract content to JSON, secure backend, optimize images, mobile UX audit
- 062b705 — fix: review findings (C1 finish tile, M1 leaderboard, M2 score, M3 avatar, M4 stale file, Me1 player_id, Me3 static files)
- d164c94 — feat: add editable story narrative — Fantom inflační příšery
- f82f2e1 — fix: modal event listeners — showModal returns promise, listeners attach before await
- d443595 — feat: wire story engine into game flow
- 28d7856 — fix: API client uses relative /api + 3s timeout
- b371bd4 — fix: dice rotations, story chapter async, tile messages after modal

### Key decisions
1. Kanban board `econquest-refactor` vytvořen pro 5 paralelních tasků (T1-T5) + 1 review (T6)
2. T1 (code-worker) vyčerpal iteration budget (150/150) — orchestrátor dokončil ručně
3. Story engine navržen jako editovatelný JSON (data/story.json) — frontend jen čte a zobrazuje
4. Modal systém přepracován: showModal() vrací Promise, listenery se navazují synchronně před await
5. API client používá relativní /api + 3s AbortController timeout (funguje i bez backendu)

### Bugs found and fixed
- C1 (critical): handleTile finish case `return` → `break` (game stall na cíli)
- M1: Leaderboard fetch — tab param odstraněn, data.leaderboard místo data.players, field name mapping
- M2: finalScore = coins (ne coins+tile), maxStreak z player state (ne hardcoded 0)
- M3: Player token AVATARS[player.avatar] místo numeric index
- M4: Smazán stale root-level game-data.js
- Me1: Odstraněn redundantní player_id z finish request
- Me3: Static files allowlist místo exposure celého adresáře
- Modal listenery:showModal promise pattern opraven (listenery před await)
- Dice: FACE_ROTATIONS přepsány na standardní 3D kostku
- Story checkChapter: async s Promise, čeká na klik
- Tile messages: přesunuty až po modal (zdvojené okno)

### Environment notes
- Python .venv v project root, FastAPI na portu 8088
- Backend musí běžet pro leaderboard; hra funguje i bez něj (best-effort API)
- Port 8000 je obsazený systémovou službou (root proces)

### Next steps
- Rozšířit kvíz bank (31 → 100+)
- Adaptivní obtížnost
- service-worker.js pro PWA
- Reálné mobilní testování
- Push na GitHub remote

## Session Log (2026-12-19, GitHub deployment)
- v4.2 uncommitted práci (3 režimy, obchod, buffy, kvízy) zasantrováno jako 17f7b58
- Force-push na existující repo tomaspalebny/econquest (přepsalo dubnovou verzi; obsah zůstal v historii jako 57cb548)
- Repo přepnuto na public, zapnut GitHub Pages (legacy, branch main, path /)
- LIVE: https://tomaspalebny.github.io/econquest/ — ověřeno browserem: landing → registrace → gameboard, 128 tile elementů, story intro modal OK
- Omezení: leaderboard na Pages nefunguje (static host, bez FastAPI); hra má offline fallback
- Pozn.: handleStartGame vyžaduje jméno I školu (select) — ne bug, validační hláška
