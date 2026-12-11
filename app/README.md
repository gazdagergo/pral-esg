# ESG Lens

Upload a small company's 2025 folder (invoices, statements, spreadsheets), answer a few questions, and download the ESG report, the filled-in 22-question supplier questionnaire and the `MKIK-ESG-2026` submission JSON. Every number keeps its source.

```
cd app
npm install
npm run dev      # http://localhost:5173
npm test         # engine tests, incl. the reference check of sample companies 01–03
```

- **Calculation engine:** `src/engine/` – pure TypeScript, moved from the `esg-jelentes` branch (parsing PDF/Excel/CSV, the 54 fields, anomalies, owner questions, submission JSON and its validator). It runs in the browser; files are never uploaded anywhere.
- **Screens:** `src/screens/` – four steps: Papírok (upload, reading, month grid, company data) → Kérdések → Átnézés → Jelentés (report, PDFs, submission). Old step names (`company`, `processing`, `export`) still work as aliases for the tour.
- **Sample companies:** not in the UI; only the pitch tour loads company 01 from `../hackathon/` (`src/samples.ts`).
- **Pitch:** `public/tour/` – open `/tour/index.html`. → / ← step, **N** opens the presenter window (script, stopwatch, next step). Allow pop-ups for the site.

## Saját MI bekötése / Bring your own AI

The app works without AI (everything can be typed by hand). AI only reads scanned pages and invoices the rules cannot read. **We provide no AI**: the company plugs in its own, or none. The key stays on the server (or the PC) and never reaches the browser.

| Path | Set |
| --- | --- |
| Claude | `ANTHROPIC_API_KEY=sk-ant-…` (optional `AI_MODEL`) |
| Any OpenAI-compatible service, e.g. Mistral (EU) | `AI_PROVIDER=openai`, `AI_BASE_URL=https://api.mistral.ai/v1`, `AI_API_KEY`, `AI_MODEL` (must read images) |
| Local Ollama | `AI_PROVIDER=openai`, `AI_BASE_URL=http://localhost:11434/v1`, `AI_MODEL=llama3.2-vision` (no key) |
| None | nothing set, or `AI_PROVIDER=none` |

Where it goes: Docker/server → `.env` next to `docker-compose.yml` (copy `.env.example`, it has an example for each path); `npm start` → environment variables; desktop app → **Beállítások → MI beállítása** (saved in `%APPDATA%/ESG-Lens/.env`, the server restarts). `AI_DAILY_LIMIT` caps calls per day (default 300). An image goes to the chosen service: with a local Ollama it stays on the machine (the app says so).

## Run as a server

```
npm run build    # dist/ (app) + dist-server/ (server, one file)
npm start        # http://localhost:8080  (PORT, HOST, STATIC_DIR env)
```

`/api/ai/status`, `/ocr`, `/scan`, `/extract` are served by `server/`. In `npm run dev` the `/api` calls are proxied to `localhost:8080`: start `npm start` in a second terminal to get AI in dev, otherwise the app sees "no AI" and works by hand.

## Docker

```
cp .env.example .env     # optional, pick a block
docker compose up        # http://localhost:8080
docker compose --profile helyi-modell up   # also starts a local Ollama (set AI_BASE_URL=http://ollama:11434/v1)
```

With the local model, pull it once: `docker compose exec ollama ollama pull llama3.2-vision`.

## Desktop app (Windows)

ESG Lens also runs as its own window. It starts the same server on `127.0.0.1` only (fixed port 38417, so saved data survives restarts), and every file stays on the machine. AI is set in the menu **Beállítások → MI beállítása** (provider, address, model, key; the key is never shown again).

```
npm run desktop         # builds if needed, then opens the window
npm run desktop:build   # release/ESG-Lens-1.0.0.exe – one portable file, no install
```

The `.exe` is not code-signed: Windows SmartScreen may warn on first start ("More info → Run
anyway"), and machines with a strict application-control policy block it.

ZIP upload is not wired (unzip first).

## Hidden company run (04)

1. Kezdjük a papírokkal → drop the `04_…` folder; reading starts at once. Check **Kamarai azonosító** is `04`.
2. Answer the questions (type in numbers from any scanned page).
3. Átnézés → Jelentés → **Adatfájl letöltése (JSON)** downloads `MKIK-ESG-2026_04.json`.
   Optional check: `python3 ../hackathon/MKIK_ESG_versenyzoi_csomag/kimeneti_formatum/ellenorzo.py MKIK-ESG-2026_04.json`

## Futtatási módok és MI

- **Webalkalmazás (PWA):** a `dist/` statikus fájlként bárhonnan kiszolgálható; telepíthető, első megnyitás után offline is fut (`public/sw.js` csak a program fájljait tárolja, céges adatot soha). Minden adat a felhasználó böngészőjében marad.
- **Docker (saját szerver):** `docker compose up -d` → http://localhost:8080. A cég MI-kulcsa a `.env`-be kerül (`ANTHROPIC_API_KEY=…`, opcionálisan `AI_MODEL`).
- **MI (nem kötelező):** ha a kiszolgálón nincs MI, a felhasználó a fejléc „MI” gombjával saját Anthropic-kulcsot adhat meg; ekkor a böngésző közvetlenül hívja a Claude-ot (`src/ai/browser.ts`). Csak megbízható modellek: `claude-opus-5-5` (alapértelmezett) és `claude-sonnet-5-5` (`src/ai/models.ts`); a szerver más Claude-modellt nem fogad el.
- **Ismertető oldal:** `/landing/` (`public/landing/index.html`).
