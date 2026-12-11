# ESG Lens – clickable prototype

A look-and-feel prototype for ideation. **Everything is mocked**: there is no backend, and processing, recalculation and the PDF export are simulated. Values come from fixtures in `src/mocks/`, built from sample company 01 (Kovászos Kenyér Kft.).

```
cd prototype
npm install
npm run dev
```

## Flow

Landing → Vállalkozás → Dokumentumok → Feldolgozás → Hiánypótlás → Ellenőrzés → Eredmények → Export.
Use **Kipróbálom mintaadatokkal** on the landing page for the fastest click-through. **Verseny mód** (top right) switches to the dense competition workspace. **Újrakezdés** clears the state (it's kept in localStorage).

Things to try:
- the failed fuel statement on the processing screen → **Újrapróbálás**
- **Nem tudom** on a question: the field stays missing instead of turning into 0 or "no"
- **Továbbítás** on a question: hand it over to the CEO or the admin
- the review cards → evidence inspector with the highlighted invoice line, approval and correction history
- results → click any number to see its source
- export → validation checklist, filled 22-question questionnaire, JSON and CSV downloads

## Structure

- `src/mocks/` – fixtures (fields, documents, questions, evidence). Replace these with API calls when the backend exists.
- `src/store.tsx` – app state and derived field status/values
- `src/screens/` – one file per step, plus `Competition.tsx`
- `src/components/` – shell/stepper, evidence drawer, UI primitives

Built from the ChatGPT brief with React, TypeScript, Tailwind and Geist. The shadcn/ui CLI wasn't used: the few primitives are hand-written in `components/ui.tsx` in the same style.
