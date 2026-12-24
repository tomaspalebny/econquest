# EconQuest — Návod na nasazení

## Struktura projektu

```
econquest/
├── index.html          # Frontend (vše v jednom souboru)
├── api.py              # Backend (FastAPI + SQLite)
├── requirements.txt    # Python závislosti
├── start.sh            # Spouštěcí skript
├── rector.mp3          # Audio pro checkpoint (volitelné)
├── econquest.db        # SQLite databáze (vytvoří se automaticky)
└── images/             # Ilustrace (board, checkpointy, eventy)
    ├── board-illustrated.jpg
    ├── econquest-hero.jpg
    ├── loc-*.jpg
    └── *.jpg
```

**Předpoklady:** Python 3.9+ a pip.

---

## 1. Lokální počítač (vývoj/testování)

Nejjednodušší varianta — spustíš na svém notebooku.

```bash
# Stáhni/zkopíruj složku econquest
cd econquest

# Nainstaluj závislosti
pip install -r requirements.txt

# Spusť server
python -m uvicorn api:app --host 127.0.0.1 --port 8000

# Otevři v prohlížeči
# http://localhost:8000
```

Nebo jednoduše:
```bash
bash start.sh
```

**Výhody:** Okamžité, žádné náklady, žádná konfigurace.
**Nevýhody:** Přístupné jen z tvého počítače. Když ho vypneš, hra neběží.

---

## 2. Zdarma (bez vlastního serveru)

### Varianta A: Railway.app (doporučeno, nejsnazší)

[Railway](https://railway.app) nabízí free tier s 500 hodinami/měsíc.

1. **Vytvoř účet** na railway.app (přes GitHub)

2. **Přidej soubor `Procfile`** do složky econquest:
```
web: uvicorn api:app --host 0.0.0.0 --port ${PORT:-8000}
```

3. **Přidej `runtime.txt`**:
```
python-3.11
```

4. **Nahraj na GitHub** a propoj s Railway:
```bash
cd econquest
git init
git add .
git commit -m "EconQuest v4.2"
gh repo create econquest --private --push
```

5. V Railway dashboard: **New Project → Deploy from GitHub → vyber repo**

6. Railway automaticky detekuje Python, nainstaluje requirements.txt a spustí Procfile.

**URL:** Railway přidělí `econquest-production-xxxx.up.railway.app`

---

### Varianta B: Render.com

[Render](https://render.com) má free tier (750 hodin/měsíc, ale usíná po 15 min neaktivity).

1. Vytvoř účet, klikni **New → Web Service**
2. Propoj GitHub repo
3. Nastav:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn api:app --host 0.0.0.0 --port $PORT`
4. Deploy

**Pozor:** Free tier na Renderu usíná — první načtení po neaktivitě trvá ~30 sekund.

---

### Varianta C: Fly.io

[Fly.io](https://fly.io) nabízí free tier se 3 sdílenými VM.

1. Nainstaluj `flyctl`:
```bash
curl -L https://fly.io/install.sh | sh
```

2. Přidej `fly.toml` do složky:
```toml
app = "econquest"
primary_region = "fra"  # Frankfurt, blízko ČR

[build]
  builder = "paketobuildpacks/builder:base"

[env]
  PORT = "8080"

[http_service]
  internal_port = 8080
  force_https = true

[[vm]]
  size = "shared-cpu-1x"
  memory = "256mb"
```

3. Přidej `Procfile`:
```
web: uvicorn api:app --host 0.0.0.0 --port 8080
```

4. Deploy:
```bash
fly auth login
fly launch
fly deploy
```

---

### Varianta D: Pouze statický frontend (bez žebříčku)

Pokud nepotřebuješ backend (žebříček, registrace), stačí nahrát soubory na jakýkoli statický hosting:

- **GitHub Pages** (zdarma): `Settings → Pages → Deploy from branch`
- **Netlify** (zdarma): drag & drop složky na netlify.com
- **Vercel** (zdarma): propojení s GitHub repem

V tomto režimu hra funguje kompletně, jen nefungují API endpointy (žebříček, ukládání skóre). Hra ukládá vše do paměti prohlížeče.

---

## 3. Dedikovaný server (produkce)

Pro ostrý provoz na econquest.econ.muni.cz nebo podobné doméně.

### Požadavky na server

- **OS:** Ubuntu 22.04+ / Debian 12+
- **CPU:** 1-2 vCPU
- **RAM:** 1-2 GB (SQLite je nenáročné)
- **Disk:** 500 MB
- **Cena:** VPS od ~100 Kč/měsíc (Wedos, Hetzner, DigitalOcean)

### Krok za krokem

#### 1. Příprava serveru

```bash
# Připoj se na server
ssh user@tvuj-server.cz

# Aktualizuj systém
sudo apt update && sudo apt upgrade -y

# Nainstaluj Python a Nginx
sudo apt install -y python3 python3-pip python3-venv nginx certbot python3-certbot-nginx
```

#### 2. Nahraj projekt

```bash
# Na serveru vytvoř složku
sudo mkdir -p /opt/econquest
sudo chown $USER:$USER /opt/econquest

# Z lokálního PC přenesení souborů
scp -r econquest/* user@tvuj-server.cz:/opt/econquest/
```

Nebo přes Git:
```bash
cd /opt/econquest
git clone https://github.com/tvuj-ucet/econquest.git .
```

#### 3. Python virtual environment

```bash
cd /opt/econquest
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

#### 4. Systemd service (automatické spouštění)

Vytvoř soubor `/etc/systemd/system/econquest.service`:

```ini
[Unit]
Description=EconQuest Game Server
After=network.target

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/opt/econquest
Environment=PATH=/opt/econquest/venv/bin:/usr/bin
ExecStart=/opt/econquest/venv/bin/uvicorn api:app --host 127.0.0.1 --port 8000 --workers 2
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
# Nastav práva
sudo chown -R www-data:www-data /opt/econquest

# Aktivuj a spusť službu
sudo systemctl daemon-reload
sudo systemctl enable econquest
sudo systemctl start econquest

# Ověř, že běží
sudo systemctl status econquest
```

#### 5. Nginx reverse proxy

Vytvoř `/etc/nginx/sites-available/econquest`:

```nginx
server {
    listen 80;
    server_name econquest.econ.muni.cz;  # Tvoje doména

    # Přesměrování na HTTPS (aktivuje se po certbot)
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Pro WebSocket (pokud bude multiplayer)
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # Cache pro statické soubory (obrázky)
    location /images/ {
        proxy_pass http://127.0.0.1:8000/images/;
        expires 7d;
        add_header Cache-Control "public, immutable";
    }
}
```

```bash
# Aktivuj konfiguraci
sudo ln -s /etc/nginx/sites-available/econquest /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 6. HTTPS certifikát (Let's Encrypt)

```bash
sudo certbot --nginx -d econquest.econ.muni.cz
# Certbot automaticky upraví Nginx konfiguraci
# Obnova je automatická (cron)
```

#### 7. Zálohování databáze

Přidej do cronu (`crontab -e`):

```cron
# Denní záloha databáze ve 3:00
0 3 * * * cp /opt/econquest/econquest.db /opt/econquest/backups/econquest-$(date +\%Y\%m\%d).db
# Smazání záloh starších 30 dní
0 4 * * * find /opt/econquest/backups -name "*.db" -mtime +30 -delete
```

```bash
mkdir -p /opt/econquest/backups
```

#### 8. Monitoring

```bash
# Jednoduchý health check - přidej do cronu
*/5 * * * * curl -sf http://localhost:8000/ > /dev/null || sudo systemctl restart econquest
```

---

## Srovnání variant

| | Lokální | Zdarma (Railway/Render) | Dedikovaný server |
|---|---|---|---|
| **Náklady** | 0 Kč | 0 Kč | ~100-300 Kč/měs |
| **Vlastní doména** | ❌ | ✅ (CNAME) | ✅ |
| **HTTPS** | ❌ | ✅ (automaticky) | ✅ (Let's Encrypt) |
| **Dostupnost** | Jen lokálně | 24/7 (s omezeními) | 24/7 |
| **Výkon** | Závisí na PC | Sdílený, omezený | Plný kontrola |
| **Žebříček/DB** | ✅ (SQLite) | ✅ (SQLite) | ✅ (SQLite/PostgreSQL) |
| **Obtížnost** | Snadné | Snadné | Střední |
| **Vhodné pro** | Vývoj, demo | Testování, malý provoz | Ostrý provoz |

---

## Migrace na PostgreSQL (volitelné, pro velký provoz)

Pokud by hra měla tisíce hráčů denně, SQLite může být úzké hrdlo.
Stačí nahradit `api.py`:

1. `pip install asyncpg databases`
2. Změnit `sqlite3.connect(...)` na async PostgreSQL pool
3. Upravit SQL syntax (SERIAL místo AUTOINCREMENT atd.)

Pro aktuální rozsah je SQLite naprosto dostačující — zvládne stovky souběžných hráčů.

---

## Rychlý start (TL;DR)

```bash
git clone <repo-url> econquest
cd econquest
pip install -r requirements.txt
python -m uvicorn api:app --host 0.0.0.0 --port 8000
# → http://localhost:8000
```

---

## Varianta bez serveru (v5)

Hra funguje i čistě staticky: GitHub Pages, školní web, USB disk s lokálním serverem.

1. Nahraj celou složku (bez `api.py` je to v pořádku).
2. V `static/js/config.local.js` nastav `window.ECONQUEST_CONFIG = { backend: 'offline' };`.
   Případně stačí otevřít hru s parametrem `?offline=1`.
3. Výchozí nastavení `auto` se jednou zeptá na `/api/stats`. Když server neodpoví do 1,5 s, hra jede offline.

V offline režimu se žebříček ukládá do `localStorage` daného prohlížeče, takže je vidět jen na tom zařízení (hodí se pro jeden počítač ve třídě).

Pozor: hru nejde otevřít přímo jako `file://`, protože ES moduly potřebují HTTP. Lokálně stačí `python3 -m http.server`.

## Serverová varianta: bezpečnost (v5)

- `SECRET_KEY` nastav v `.env`, jinak po restartu přestanou platit rozehrané hry (server to zapíše do logu).
- `CORS_ORIGINS` je ve výchozím stavu prázdné, protože frontend běží na stejné doméně. Další domény přidej čárkou.
- Server přijme jen takové změny skóre, které mohou podle `data/*.json` a `data/rules.json` ve hře opravdu nastat. Po změně obsahu stačí restart.
- Přezdívky smí obsahovat jen písmena, čísla a běžnou interpunkci.
