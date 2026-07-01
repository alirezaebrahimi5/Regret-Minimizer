.PHONY: dev dev-env backend frontend install test

dev-env:
	@test -f backend/.env || cp backend/.env.example backend/.env
	@test -f frontend/.env || cp frontend/.env.example frontend/.env
	@echo "✓ backend/.env and frontend/.env ready (DEV_MODE=true, no API keys needed)"

install: dev-env
	cd backend && python -m venv .venv 2>/dev/null || true
	cd backend && . .venv/bin/activate && pip install -e ".[dev]"
	cd frontend && npm install

backend: dev-env
	cd backend && . .venv/bin/activate && uvicorn app.main:app --reload --port 8000

frontend: dev-env
	cd frontend && npm run dev

dev: dev-env
	@echo "Start backend:  make backend"
	@echo "Start frontend: make frontend"
	@echo "DEV_MODE=true — OpenAI & Stripe use mock responses (no tokens required)"

test:
	cd backend && . .venv/bin/activate && pytest -q
	cd frontend && npm run lint
