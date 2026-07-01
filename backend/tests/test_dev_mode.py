import pytest

from app.config import settings


@pytest.mark.asyncio
async def test_health_dev_mode_flag(client, monkeypatch):
    monkeypatch.setattr(settings, "dev_mode", True)
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["dev_mode"] is True
    assert data["mock_external_apis"] is True


@pytest.mark.asyncio
async def test_billing_mock_checkout_in_dev_mode(client, monkeypatch):
    monkeypatch.setattr(settings, "dev_mode", True)
    response = await client.post(
        "/api/v1/billing/checkout",
        json={"plan": "premium", "customer_email": "test@example.com"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["mode"] == "mock"
    assert "checkout_url" in data
    assert "mock" in data["message"].lower() or "DEV_MODE" in data["message"]


@pytest.mark.asyncio
async def test_billing_requires_stripe_when_not_dev(client):
    response = await client.post(
        "/api/v1/billing/checkout",
        json={"plan": "premium"},
    )
    assert response.status_code == 502


@pytest.mark.asyncio
async def test_advisor_mock_source_in_dev_mode(client, monkeypatch):
    monkeypatch.setattr(settings, "dev_mode", True)
    response = await client.post(
        "/api/v1/advisor/chat",
        json={"message": "Should I change jobs?", "plan": "premium"},
    )
    assert response.status_code == 200
    assert response.json()["source"] == "mock"
