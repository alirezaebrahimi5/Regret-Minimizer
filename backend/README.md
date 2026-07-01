# Regret Minimizer API

FastAPI backend for Monte Carlo regret simulations, AI advisor, and billing.

## Quick start (local dev — no OpenAI / Stripe keys)

```bash
make dev-env          # copies .env with DEV_MODE=true
cd backend && source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

Or from repo root: `make install` then `make backend`.

## DEV_MODE

Set in `backend/.env`:

```env
DEV_MODE=true
```

When enabled:

| Service | Behavior |
|---------|----------|
| **Advisor** | Mock responses (`source: mock`) — OpenAI is never called |
| **Stripe checkout** | Mock checkout URL — `STRIPE_SECRET_KEY` not required |
| **`GET /health`** | Returns `"dev_mode": true` |

When `DEV_MODE=false` (production):

- Set `OPENAI_API_KEY` for live LLM advisor replies
- Set `STRIPE_SECRET_KEY` + `STRIPE_PRICE_PREMIUM` / `STRIPE_PRICE_BUSINESS` for live billing

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health + dev_mode flag |
| POST | `/api/v1/simulations/run` | Monte Carlo simulation |
| POST | `/api/v1/advisor/chat` | Advisor (mock in dev) |
| POST | `/api/v1/advisor/chat/stream` | Streaming advisor |
| POST | `/api/v1/billing/checkout` | Checkout (mock in dev) |

## Tests

```bash
pytest
```
