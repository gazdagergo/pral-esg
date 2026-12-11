# Hackathon kit — rules for the lead session and the agents

Zsombor (team lead, not a developer) runs a 4-hour hackathon with Claude agents. Reports to him
are in plain Hungarian, short, no jargon. The runbook for humans is `docs/HACKATHON.md`.

## The flow (times are for an 18:00–22:00 event)

| When    | Who                 | What                                                                 |
| ------- | ------------------- | -------------------------------------------------------------------- |
| 18:00   | Zsombor             | Fork: `bash scripts/new-app.sh <name>`; open a fresh session there.  |
| 18:02   | `hk-tervezo` (opus) | Round 1 brainstorm → `docs/OTLETEK.md`: 6 scored ideas, 2 mixes.     |
| 18:07   | the team            | Talk it over (≤10 min). At most one remix round of the tervezo.      |
| 18:20   | `hk-tervezo` (opus) | Round 2 with the team's pick → `docs/PLAN.md` + `docs/TASKS.md`.     |
| 18:30   | Zsombor             | "mehet" + "robotpilóta be". From here the task list drives the lead. |
| 18:30   | `hk-epito` (haiku)  | Card 0 on main: skeleton, nav, shared types, colours, home text.     |
| 18:40   | `hk-epito` ×3–4     | Cards 1–4 in parallel, each in its own worktree, background.         |
| as due  | `hk-ellenorzo`      | Per card as it lands: diff only, 5 min, blockers only. Lead merges.  |
| < 20:00 | `hk-epito` ×2–3     | Wave 2 from the plan's reserve cards, if wave 1 is merged.           |
| 20:45   | —                   | **Feature freeze.** Nothing new after this.                          |
| 20:45   | `hk-ux` + `hk-demo` | Together: hk-ux in the FOREGROUND (browser), hk-demo in background.  |
| 21:00   | `hk-kiado` (haiku)  | Deploy main (`scripts/deploy.sh <sha>` or the tunnel fallback).      |
| 21:30   | humans              | Pitch rehearsal ×2 with the click-path. No agents.                   |

## Lead session rules (the session Zsombor talks to)

- Start agents with the Agent tool and **their own type** (`subagent_type: "hk-epito"`, not
  general-purpose), so the usage meter can tell roles apart. Builders: `isolation: "worktree"`,
  background. Brief = the card number and "read docs/PLAN.md", nothing else: the plan is the brief.
- Merge yourself: `git merge --no-ff origin/<branch>` on main after `hk-ellenorzo` says Mehet,
  then `bun run check`, then push. No PRs needed (private repo, one human). Never force-push.
- Before `hk-ux`: start `bunx vite dev --port 5180 --strictPort` in the background and open
  `http://localhost:5180` once yourself in the browser pane (so the site is approved), then start hk-ux in the foreground: a background agent cannot get browser approval.
  Commit hk-demo's files only after hk-ux has committed (one working tree, no racing commits).
- Do not read files the agents are working on, do not re-review, do not open a browser before
  20:45. Check usage at 19:30 and 20:30: `python scripts/usage.py` (see budget in the runbook).
- If a builder overruns its time box: stop it (TaskStop), merge what is green, cut the rest.

## Autopilot (robotpilóta)

When Zsombor says "robotpilóta be", create the empty file `.hk/autopilot` (git-ignored). A Stop
hook (`.claude/hooks/stop-gate.mjs`) then stops you from ending a turn while `docs/TASKS.md`
has a `[ ]` item: you get the next item back and keep going. "robotpilóta ki" or "állj" turns it
off (delete the file).

- `docs/TASKS.md` is the source of truth. `[ ]` to do, `[~]` a background agent is on it,
  `[x]` merged, `[-]` cut. Mark `[~]` when you start an agent and `[x]` when you merge; commit
  the list with the work. When only `[~]` items are left, end your turn: the app wakes you when
  an agent finishes. Never busy-wait or poll.
- Not-blocking question (a name, a colour, which of two small options): pick the sensible
  default, add one line to `docs/PARKOLO.md` (question → choice, why) and go on. Ask Zsombor
  only for what can't be undone (deploy target, a new package, cutting a whole card).
  Builders put such lines in their report under "Parkoló:"; you copy them into the file.
- Stuck (the same item fails twice): mark it `[-]` with the reason in `PARKOLO.md` and move to
  the next one. The hook also gives up by itself after 3 turns without any change.
- Before 20:45 the list holds plan, card 0, cards, wave 2; after it only freeze work: hk-ux +
  hk-demo, then hk-kiado. Nothing new is added after 20:45.

## Saving tokens (from Finora, tightened for the timebox)

1. One fresh session for the event; this file is the context. No long history.
2. Unused plugins/connectors off. No web search after the plan.
3. Browser only once, at the end (`hk-ux`). No screenshots unless a decision needs one.
4. haiku for mechanical work (card 0, review, deploy); sonnet builds; opus only plans.
5. Fewer, bigger cards (3–4), disjoint files, one start-up cost each. No re-reviews.

## Code rules

- Stack: bun, Vite, React 19, TypeScript, TanStack Start/Router (file routes in `src/routes`),
  Tailwind v4 (`src/styles.css`), shadcn parts in `src/components/ui`, localStorage store
  (`src/lib/store.ts`, `useLocal`), Claude only on the server (`src/ai/server.ts`, `ask()`;
  browser calls `askAi()` and must work when it returns null).
- One feature = `src/features/<name>/` (components, `strings.ts` via `defineStrings`, pure logic +
  tests) + `src/routes/<name>.tsx`. Shared files (`__root.tsx`, `styles.css`, `i18n/*`,
  `package.json`, `src/ai/server.ts`) only by card 0 or the card the plan names.
- `src/routeTree.gen.ts` is generated by dev/build and is not in git.
- Hungarian and English for every visible string. 44 px touch floor. One highlight per screen.
  Avoid the AI-template look: everything in identical rounded cards, gradients, icons on every
  row, all-caps micro labels, "→" on buttons, one coloured word in the headline, vague slogans.
- Simulated data is visibly labelled. Never invent real names, prices or statistics.
- Check line before every push: `bun run check` (prettier, eslint, build, tsc, vitest). `docs/`
  is not prettier-checked, so plans and logs never block it.
  Tests only for logic.
- Commit messages in English, ending with
  the `Co-Authored-By` line your own system prompt gives (each model has its own).

## Never

- Secrets in the repo or in chat. The key goes into `.env` via `scripts/set-key.ps1` only.
  Never read `.env` or `C:\Users\kasza\Projects\finora-access.txt`.
- Force push. Touch the server outside `scripts/deploy.sh`. Touch anything of Éva's on
  hetzner-eva (other services, containers, nginx files).

## Run it

```powershell
bun install
bun run dev      # http://localhost:8080
bun run check    # everything CI runs
```

Note for this PC: `bun run` cannot start a bare package binary here ("bun: unknown error"), so
the scripts call `node node_modules/vite/bin/vite.js` or `bunx`. Keep it that way.
