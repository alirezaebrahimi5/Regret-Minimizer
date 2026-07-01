# Regret Minimizer — Frontend

React 19 + Vite + Tailwind CSS decision workspace.

## Quick start

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:3000 — API proxy targets http://localhost:8000.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | TypeScript check |

## Features

- Decision templates (career, finance, relocation, business)
- Per-decision local storage (privacy-first)
- Tabbed workspace: Setup, Analysis, Journal, Community
- Server-side Monte Carlo when API is available; offline fallback
