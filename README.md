# Hackathon kit

A starter app, a timeboxed agent team and a runbook for turning a hackathon theme into a working,
deployed, demo-ready app in 4 hours with Claude agents.

- **Runbook (Hungarian):** [docs/HACKATHON.md](docs/HACKATHON.md)
- **Rules for the agents:** [CLAUDE.md](CLAUDE.md), agents in `.claude/agents/hk-*.md`
- **Start an app:** `bash scripts/new-app.sh <name> --github`
- **Run:** `bun install`, `bun run dev` (http://localhost:8080), `bun run check`
- **Claude key:** `powershell -File scripts\set-key.ps1` (hidden input, goes to `.env`, never committed)
- **Usage meter:** `python scripts/usage.py`

Stack: bun, Vite, React 19, TypeScript, TanStack Start, Tailwind v4, shadcn/ui, vitest. One
server-side Claude route (`/api/ai/ask`, Haiku by default, `AI_MODEL` switches).
