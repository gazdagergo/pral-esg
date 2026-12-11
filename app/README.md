# ESG Lens

Upload a small company's 2025 folder (invoices, statements, spreadsheets), answer a few questions, and download the ESG report, the filled-in 22-question supplier questionnaire and the `MKIK-ESG-2026` submission JSON. Every number keeps its source.

```
cd app
npm install
npm run dev      # http://localhost:5173
npm test         # engine tests, incl. the reference check of sample companies 01–03
```

- **Calculation engine:** `src/engine/` – pure TypeScript, moved from the `esg-jelentes` branch (parsing PDF/Excel/CSV, the 54 fields, anomalies, owner questions, submission JSON and its validator). It runs in the browser; files are never uploaded anywhere.
- **Screens:** `src/screens/` – the guided flow Vállalkozás → Dokumentumok → Feldolgozás → Hiánypótlás → Ellenőrzés → Eredmények → Export, plus **Verseny mód** (top right) for the hidden company.
- **Sample companies:** "Kipróbálom mintaadatokkal" and the upload page load companies 01–03 straight from `../hackathon/`.
- **Pitch:** `public/tour/` – open `/tour/index.html`. → / ← step, **N** opens the presenter window (script, stopwatch, next step). Allow pop-ups for the site.

Not wired yet: AI reading of scanned images and unreadable invoices (the engine asks for the number instead), ZIP upload (unzip first).

## Competition run (company 04)

1. Verseny mód → **Mappa feltöltése**, drop the `04_…` folder (the id is taken from the folder name; check it in the header).
2. Answer the open questions (right column), type in numbers from any scanned page.
3. **JSON letöltése** → `MKIK-ESG-2026_04.json`. Optionally check it: `python3 ../hackathon/MKIK_ESG_versenyzoi_csomag/kimeneti_formatum/ellenorzo.py MKIK-ESG-2026_04.json`
