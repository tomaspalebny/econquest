# EconQuest — Project Memory

## Goal
Vzdělávací desková hra "Projdi Brnem na ECON MUNI" — gamifikovaná výuka ekonomie pro středoškoláky a návštěvníky dne otevřených dveří. Hráči postupují po mapě Brna, odpovídají na ekonomické otázky, získávají ECO mince a soutěží v žebříčku. 1–4 lokální hráče na jednom zařízení.

## Tech Stack
- Frontend: Vanilla HTML/CSS/JS, ES modules (11 JS modulů + 4 CSS soubory)
- Backend: FastAPI + SQLite (uvicorn)
- Content: data/*.json (7 herních dat + story.json)
- Images: WebP + JPEG, responzivní varianty pro board
- PWA: manifest.json, service worker (částečně)

## Architecture (post-refactor 2026-06-23)
```
index.html              — minimal entry (232 lines, links CSS + JS modules)
static/css/             — reset, screens, components, responsive
static/js/              — main, game-data, game-engine, dice, board-renderer,
                          modal, registration, leaderboard, api-client, audio,
                          screen-manager, story
data/                   — checkpoints, tiles, events, quizzes, investments,
                          chances, rest-tiles, story (+ STORY_README.md)
scripts/                — validate-content.py, optimize_images.py, compress_board.py
api.py                  — FastAPI backend s session tokeny, rate limiting, score verification
images/                 — WebP + JPEG (~21 obrázků, komprimováno)
manifest.json           — PWA manifest
.env.example            — env vars dokumentace
MOBILE_AUDIT.md         — mobilní UX findings
REVIEW.md               — code review výsledky (T6)
```

## Story Engine
- data/story.json — editovatelný příběh "Fantom inflační příšery"
- 4 kapitoly vázané na checkpointy (0-2, 3-5, 6-8, 9-11)
- Intro modal při startu hry, chapter modal při novém checkpointu, finále na endscreen
- Narativní hlášky pro každý tile typ, pass-phone, streak, low-coins
- static/js/story.js — engine module (showStoryIntro, checkChapter, showStoryFinale, getTileMessage, getPassPhoneMessage)

## Current Status (2026-12-19)
- v4.2 zasantrovana (17f7b58): 3 herni rezymy (maturant/student/zamestnanec), vybava (obchod), buffy, rozsirene kvizy, pomocky 50/50 + jina otazka, streak bonus
- Pushnuto na GitHub: https://github.com/tomaspalebny/econquest (public, force-push pres stare dubnove repo)
- GitHub Pages LIVE: https://tomaspalebny.github.io/econquest/ — ověřeno v prohlížeči (landing → registrace → gameboard, story intro modal)
- Leaderboard na Pages NEFUNGUJE (static hosting, žádný FastAPI) — hra používá offline fallback (localStorage); api.py zůstává v repu pro lokální běh (uvicorn, port 8088)
- Testy: 13 passed, validate-content OK
- T1 ✓ Refaktoring index.html do modulů
- T2 ✓ Extrakce obsahu do JSON
- T3 ✓ Backend zabezpečení (session tokeny, rate limiting, score verification)
- T4 ✓ Optimalizace obrázků (WebP, responzivní, lazy loading)
- T5 ✓ Mobilní UX audit (viewport, touch targety, PWA)
- T6 ✓ Code review — 1 critical + 4 major opraveno

Bugfixy po review:
- Modal event listenery — showModal vrací promise, listenery se navazují před await
- Dice FACE_ROTATIONS — standardní 3D kostka rotace
- API client — relativní /api + 3s timeout
- Story chapter — async s Promise, čeká na klik
- Tile messages — až po modal, ne před

HEAD: b371bd4

## Blockers
Žádné. Hra je funkční — landing → registrace → intro příběh → board → quiz/event/invest modaly → checkpoint → finále.

## Next Steps
- [ ] Rozšířit kvíz bank na 100+ otázek (aktuálně 31)
- [ ] Adaptivní obtížnost (streak-based selection)
- [ ] Doplnit service-worker.js pro PWA offline
- [ ] Testování na reálných mobilních zařízeních
- [ ] Nové mapy (Praha, Ostrava) — backlog
- [x] Push na GitHub remote (2026-12-19: tomaspalebny/econquest, public + Pages)

---
Full session history in `.hermes/session_log.md`.
