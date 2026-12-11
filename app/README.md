# ESG Lens

Upload a small company's 2025 folder (invoices, statements, spreadsheets), answer a few questions, and download the ESG report, the filled-in 22-question supplier questionnaire and the `MKIK-ESG-2026` submission JSON. Every number keeps its source.

```
cd app
npm install
npm run dev      # http://localhost:5173
npm test         # engine tests, incl. the reference check of sample companies 01–03
```

- **Calculation engine:** `src/engine/` – pure TypeScript, moved from the `esg-jelentes` branch (parsing PDF/Excel/CSV, the 54 fields, anomalies, owner questions, submission JSON and its validator). It runs in the browser; files are never uploaded anywhere.
- **Screens:** `src/screens/` – the guided flow Vállalkozás → Dokumentumok → Feldolgozás → Hiánypótlás → Ellenőrzés → Eredmények → Export.
- **Sample companies:** not in the UI; only the pitch tour loads company 01 from `../hackathon/` (`src/samples.ts`).
- **Pitch:** `public/tour/` – open `/tour/index.html`. → / ← step, **N** opens the presenter window (script, stopwatch, next step). Allow pop-ups for the site.

## Desktop app (Windows)

ESG Lens also runs as its own window, without a browser or a server. It serves the built app on
`127.0.0.1` only, and every file stays on the machine.

```
npm run desktop         # builds dist/ if needed, then opens the window
npm run desktop:build   # release/ESG-Lens-1.0.0.exe – one portable file, no install
```

The `.exe` is not code-signed: Windows SmartScreen may warn on first start ("More info → Run
anyway"), and machines with a strict application-control policy block it.

Not wired yet: AI reading of scanned images and unreadable invoices (the engine asks for the number instead), ZIP upload (unzip first).

## Hidden company run (04)

1. Jelentés készítése → company name → drop the `04_…` folder on Dokumentumok.
2. Answer the questions (type in numbers from any scanned page).
3. Export → check **Kamarai azonosító** is `04` (taken from the folder name) → **Adatfájl (JSON)** downloads `MKIK-ESG-2026_04.json`.
   Optional check: `python3 ../hackathon/MKIK_ESG_versenyzoi_csomag/kimeneti_formatum/ellenorzo.py MKIK-ESG-2026_04.json`
