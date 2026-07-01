<p align="center">
  <img src="./frontend/public/icon.svg" width="72" alt="Regret Minimizer" />
</p>

<h1 align="center">Regret Minimizer</h1>

<p align="center">
  <strong>See your future selves clearly — and choose the path with the least regret.</strong><br/>
  Privacy-first decision intelligence for ambitious professionals.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#demo">Demo</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="docs/project/CHARTER.md">Roadmap</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white" alt="Python 3.12+" />
  <img src="https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind-4-38B2AC?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white" alt="Docker" />
</p>

---

## What it is

**Regret Minimizer** is a subscription-ready web app that helps people make high-stakes life, career, financial, and business decisions with clarity. It combines structured scenario modeling, Monte Carlo regret scoring, AI guidance, accountability tracking, and anonymized community insights — all with a calm, journal-like UI.

Built for professionals at crossroads: job changes, relocation, buy vs. rent, side businesses, and strategic trade-offs.

| Pillar | What you get |
|--------|----------------|
| **Model** | Multi-scenario builder with weighted criteria and probabilistic simulations |
| **Commit** | Decision accountability — commit to a path, set review dates, track outcomes |
| **Reflect** | Journal, mood check-ins, reflection prompts, and decision health dashboards |
| **Learn** | Community insights from anonymized real-world outcomes |
| **Grow** | Premium AI advisor, business strategy hub, sharing, and billing tiers |

---

## Demo

Screenshots captured from a local run (`make install` → backend + frontend on `:8000` / `:3000`).

### Landing

![Landing page — Commit. Check in. Prove it worked.](./docs/screenshots/01-landing.png)

*Landing — decision accountability positioning with premium, reflective design*

### App screens

| Accountability Hub | Decision workspace |
| :---: | :---: |
| ![Accountability Hub dashboard](./docs/screenshots/02-dashboard.png) | ![Decision workspace overview](./docs/screenshots/03-workspace-overview.png) |
| Active decisions, review queue, accountability score | Scenarios, commit panel, share links |

| Simulation analysis | AI Advisor |
| :---: | :---: |
| ![Monte Carlo simulation analysis](./docs/screenshots/04-simulation-analysis.png) | ![AI decision advisor chat](./docs/screenshots/05-advisor.png) |
| Regret scores, distributions, scenario comparison | Structured guidance (mock LLM in dev mode) |

> Re-capture screenshots anytime: start the app, then run `node docs/screenshots/capture.mjs` (requires Playwright).

---

## Features

### Decision workspace
- Smart templates — career, finance, relocation, business, and more
- Weighted criteria builder and multi-scenario comparison
- Server-side Monte Carlo engine (2,000+ runs) with offline fallback
- Regret scoring, timeline views, mitigations, and PDF/JSON export
- End-to-end encryption option and local-first storage

### Accountability & retention
- Commit to a scenario with prediction snapshots
- Review queue with overdue tracking and email reminders
- Decision Health dashboard and portfolio analytics
- Accountability score and onboarding tour

### Premium & business tiers
- **AI Advisor** — conversational guidance with memory (OpenAI in production, mock in dev)
- **Strategy Hub** — prioritization matrix and initiative board
- **Team** collaboration surfaces
- **Stripe billing** — free / premium / business plans with webhook sync

### Platform
- Auth + encrypted cloud sync with conflict resolution
- Shareable read-only decision links
- Community outcomes ingest and insights API
- Admin dashboard (`/admin`) — users, analytics, system health
- PWA manifest + service worker for installable experience

---

## Quick start

No OpenAI or Stripe keys required — **`DEV_MODE=true`** enables mock advisor and checkout out of the box.

### Option A — Make (recommended for development)

```bash
git clone <repo-url>
cd ai-senior-engineer-template

make install          # venv + npm deps + copies .env files
make backend          # terminal 1 → http://localhost:8000
make frontend         # terminal 2 → http://localhost:3000
```

Open **http://localhost:3000**, register, and create a decision from a template.

### Option B — Docker Compose

```bash
docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Health check | http://localhost:8000/health |

### Verify the API

```bash
curl http://localhost:8000/health
# {"status":"ok","service":"Regret Minimizer API","dev_mode":true,...}
```

---

## Architecture

```mermaid
flowchart TB
  subgraph Client["Browser (React 19 + Vite)"]
    UI[Landing · Dashboard · Workspace · Advisor]
    LS[(Local storage + optional E2E encryption)]
  end

  subgraph API["FastAPI backend"]
    SIM[Simulation engine]
    ADV[Advisor agent]
    SYNC[Auth & sync]
    BILL[Stripe billing]
    COM[Community · Shares · Reminders]
    ADM[Admin]
  end

  DB[(SQLite / PostgreSQL)]
  EXT[OpenAI · Stripe · SMTP]

  UI --> LS
  UI -->|REST /api/v1| API
  API --> DB
  ADV -.->|production| EXT
  BILL -.->|production| EXT
```

| Layer | Stack |
|-------|-------|
| Frontend | React 19, Vite 6, Tailwind CSS 4, Radix UI, Recharts, React Router 7 |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 async, JWT auth |
| Data | SQLite (dev) · PostgreSQL-ready via `DATABASE_URL` |
| AI | OpenAI-compatible API (`OPENAI_API_KEY`) · mock responses in `DEV_MODE` |
| Payments | Stripe Checkout + webhooks · mock checkout in `DEV_MODE` |
| Ops | Docker, health checks, `Makefile`, pytest suite |

---

## Configuration

Copy env files (done automatically by `make dev-env`):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### DEV_MODE (local development)

| Variable | Default | Effect |
|----------|---------|--------|
| `DEV_MODE` | `true` | Mock advisor + mock Stripe — no external API keys |
| `JWT_SECRET_KEY` | dev placeholder | Change before production |
| `ADMIN_EMAILS` | `["admin@example.com"]` | Bootstrap admin role on register |
| `DATABASE_URL` | SQLite file | Switch to Postgres in production |

When `DEV_MODE=false`, set `OPENAI_API_KEY`, `STRIPE_SECRET_KEY`, and price IDs for live services. See [`backend/.env.example`](backend/.env.example).

---

## API overview

Base path: `/api/v1`

| Area | Endpoints |
|------|-----------|
| **Simulations** | `POST /simulations/run` — Monte Carlo regret analysis |
| **Advisor** | `POST /advisor/chat`, `POST /advisor/chat/stream` |
| **Auth & sync** | Register, login, encrypted decision sync |
| **Billing** | Checkout, limits, Stripe webhooks |
| **Community** | Outcome ingest, aggregated insights |
| **Shares** | Create and resolve share tokens |
| **Reminders** | Review reminder scheduling |
| **Admin** | Analytics, users, events, system config |

Interactive docs: **http://localhost:8000/docs** (when backend is running).

---

## Project structure

```
├── backend/                 # FastAPI API
│   ├── app/
│   │   ├── api/v1/          # Route modules
│   │   ├── services/        # Simulation, advisor, billing, sync…
│   │   ├── models/          # SQLAlchemy tables
│   │   └── schemas/         # Pydantic models
│   └── tests/
├── frontend/                # React SPA
│   └── src/
│       ├── pages/           # Landing, Dashboard, Workspace, Advisor…
│       ├── components/      # UI panels, shadcn-style primitives
│       └── lib/             # Storage, sync, encryption, API clients
├── docs/
│   ├── screenshots/         # README demo images
│   ├── plans/               # Implementation plans
│   └── project/             # CHARTER · BACKLOG · BOARD
├── docker-compose.yml
└── Makefile
```

---

## Development

```bash
# Backend tests
cd backend && source .venv/bin/activate && pytest

# Frontend typecheck
cd frontend && npm run lint

# Production build
cd frontend && npm run build
```

### Key routes (frontend)

| Path | Description |
|------|-------------|
| `/` | Marketing landing |
| `/dashboard` | Accountability hub |
| `/decisions/new` | Decision wizard + templates |
| `/workspace/:id` | Full decision workspace (8 tabs) |
| `/advisor` | AI decision coach |
| `/strategy` | Business prioritization hub |
| `/decision-health` | Cross-decision health metrics |
| `/settings` | Profile, billing, encryption, reminders |
| `/admin` | Admin dashboard (admin role only) |

---

## Privacy & security

- **Local-first** decision data with optional cloud sync
- **Client-side encryption** for sensitive payloads
- **No training** of public models on user data (by design)
- JWT auth, bcrypt passwords, CORS configuration
- GDPR-oriented export and deletion paths
- Anonymous community contributions — opt-in only

---

## Roadmap

| Milestone | Status |
|-----------|--------|
| M1 — Core workspace + simulation | ✅ Done |
| M2 — Premium AI Advisor + memory | 🔄 In progress |
| M3 — Business Strategy Hub | 🔄 In progress |
| M4 — Collaboration + white-label | 📋 Planned |

See [`docs/project/BACKLOG.md`](docs/project/BACKLOG.md) and [`docs/project/BOARD.md`](docs/project/BOARD.md) for detailed task tracking.

---

## Docs

| Document | Purpose |
|----------|---------|
| [`descroption.md`](descroption.md) | Full product vision |
| [`docs/project/CHARTER.md`](docs/project/CHARTER.md) | Project charter |
| [`backend/README.md`](backend/README.md) | API quick reference |
| [`frontend/README.md`](frontend/README.md) | Frontend setup |
| [`HOW_TO_USE.md`](HOW_TO_USE.md) | AI Senior Engineer template usage |

---

## Built with the AI Senior Engineer template

This app was scaffolded using the [AI Senior Engineer Repository Template](HOW_TO_USE.md) — an autopilot workflow for Cursor that runs assess → plan → design → implement → test automatically. The template lives alongside the product code; use `AGENT.md` and `.cursor/rules/` if you want the agent to extend Regret Minimizer further.

---

<p align="center">
  <sub>Regret Minimizer · Privacy-first decision intelligence · June 2026</sub>
</p>
