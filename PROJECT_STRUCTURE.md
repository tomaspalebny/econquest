# 📘 EconQuest – Project Structure

## Cíl projektu
Vzdělávací desková hra "Projdi Brnem na ECON MUNI" – gamifikovaná výuka ekonomie pro středoškoláky a návštěvníky dne otevřených dveří. Hráči postupují po herním plánu (mapa Brna), odpovídají na ekonomické otázky, získávají/sbírají ECO mince a soutěží v žebříčku. Hra je navržena pro 1–4 lokální hráče na jednom zařízení.

## Struktura adresářů
```
econquest/
├── index.html              # Kompletní frontend (2083 řádků) – vše v jednom souboru
├── api.py                  # Backend FastAPI + SQLite (357 řádků)
├── requirements.txt        # fastapi, uvicorn
├── start.sh                # Spouštěcí skript
├── NASAZENI.md             # Detailní deploy návod (lokálně, Railway, Render, Fly.io, VPS)
├── images/                 # Ilustrace a grafické assety
│   ├── econquest-hero.jpg  # Úvodní obrazovka
│   ├── board-illustrated.jpg # Herní plán (1536×2732)
│   ├── loc-*.jpg           # 14 checkpoint lokací v Brně (Špilberk, Petrov, Lužánky...)
│   ├── inflation-monster.jpg, black-friday.jpg, investor-student.jpg  # Event karty
│   ├── victory-screen.jpg, central-bank.jpg, blockchain-socks.jpg
│   └── loc-vinarska.jpg, loc-mendlak.jpg, ...
└── econquest.db            # SQLite databáze (vytvořena automaticky při prvním spuštění)
```

## Klíčové algoritmy / Logika

### Frontend (index.html)
- **Screen system**: landing → registration → gameboard → leaderboard → victory
- **Game board**: SVG overlay na ilustrované mapě Brna, tile markery na checkpointech
- **ECO coins**: měna hry, použitelná pro nápovědy (50% chance správné odpovědi), skip otázky, druhou šanci
- **Otázky**: Multi-choice (A/B/C/D) s ekonomickou tématikou, obtížnost roste s kolem
- **Streak bonus**: série správných odpovědí = násobič score
- **Event tiles**: Náhodné eventy (inflační příšera – ztráta mincí, Black Friday – sleva na nápovědu, investor – bonus)

### Backend (api.py)
- **SQLite databáze**: tabulky `players` a `games`
- **REST API endpointy**:
  - `POST /api/register` – registrace hráče (nickname, škola, třída)
  - `POST /api/game/start` – vytvoření nové hry
  - `POST /api/game/finish` – uložení výsledku + výpočet ranku
  - `GET /api/leaderboard` – individuální žebříček (top 50, filtr dle období)
  - `GET /api/leaderboard/classes` – třídní žebříček (průměr třídy)
  - `GET /api/leaderboard/schools` – školní žebříček
  - `GET /api/stats` – globální statistiky
- **Rank výpočet**: COUNT(*) her s vyšším skóre + 1 (dense ranking)
- **Period filtr**: `week` (7 dní), `month` (30 dní), `all`

### Datové toky
```
Hráč → index.html (SPA) → localStorage (průběh hry)
Hráč → POST /api/register → api.py → SQLite
Hráč → POST /api/game/start → api.py → SQLite
Hráč → POST /api/game/finish → api.py → SQLite → rank + total_players
Kdokoliv → GET /api/leaderboard → api.py → SQLite
```

## Aktuální stav
✅ **Hotovo** — hra je kompletní, refaktorovaná do modulární struktury. Příběhový engine "Fantom inflační příšery" integrovaný. Backend zabezpečený (session tokeny, rate limiting, score verification). Obrazy optimalizované (WebP). Mobilní UX auditováné.

### M3: Refaktoring a vylepšení (2026-06-23)
- Frontend rozdělen na 4 CSS + 11 JS ES modulů
- Herní obsah v 7 JSON souborech + story.json s editovatelným příběhem
- Backend: session tokeny, rate limiting, move logging, score verification, env vars
- Obrazy: WebP konverze, responzivní varianty board (375w/768w/1024w), lazy loading
- Mobilní UX: viewport user-scalable, touch targety ≥44px, PWA manifest, pass-phone screen
- Code review: 1 critical + 4 major + 5 medium/minor issues opraveno
- Příběh: 4 kapitoly vázané na checkpointy, intro/finale, narativní hlášky pro všechny tile typy

## Technické poznámky
- **Tech stack**: Vanilla HTML/CSS/JS (frontend), FastAPI + SQLite (backend)
- **Design**: Single Page Application, responzivní, mobil-friendly
- **Deploy možnosti**: Lokální (bash start.sh), Railway, Render, Fly.io, VPS s Nginx
- **Statický fallback**: GitHub Pages / Netlify / Vercel = hra funguje, jen bez žebříčku
- **Fonty**: Satoshi + General Sans (Fontshare CDN)
- **DB**: SQLite (WAL mód), vhodné pro stovky souběžných hráčů
- **Obrázky**: 14 checkpoint lokací v Brně, event ilustrace, celkem ~20 obrázků