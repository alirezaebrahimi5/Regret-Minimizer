"""Default test environment — production-like (no dev mocks) unless a test opts in."""

from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from app.config import settings
from app.db import database as db_module
from app.main import app


Path("data").mkdir(parents=True, exist_ok=True)


@pytest.fixture(autouse=True)
def production_like_settings(monkeypatch):
    monkeypatch.setattr(settings, "dev_mode", False)


@pytest.fixture(autouse=True)
def in_memory_database(monkeypatch):
    monkeypatch.setattr(settings, "database_url", "sqlite+aiosqlite:///:memory:")
    db_module.reset_db_engine()


@pytest.fixture
async def client():
    db_module.reset_db_engine()
    await db_module.init_db()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
