import pytest


@pytest.mark.asyncio
async def test_billing_checkout_mock_in_dev_mode(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "dev_mode", True)
    response = await client.post(
        "/api/v1/billing/checkout",
        json={"plan": "premium", "customer_email": "test@example.com"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["mode"] == "mock"
    assert "checkout_url" in data
    assert data["session_id"]


@pytest.mark.asyncio
async def test_billing_status(client):
    response = await client.get("/api/v1/billing/status", params={"plan": "premium"})
    assert response.status_code == 200
    assert response.json()["plan"] == "premium"


@pytest.mark.asyncio
async def test_advisor_stream(client):
    response = await client.post(
        "/api/v1/advisor/chat/stream",
        json={"message": "Should I change jobs?", "plan": "premium"},
    )
    assert response.status_code == 200
    assert "text/event-stream" in response.headers.get("content-type", "")
    body = response.text
    assert "data:" in body
    assert "done" in body


@pytest.mark.asyncio
async def test_advisor_business_combined_action(client):
    response = await client.post(
        "/api/v1/advisor/chat",
        json={"message": "Should I expand our sales team to Europe?", "plan": "business"},
    )
    assert response.status_code == 200
    actions = response.json()["actions"]
    assert any(a["type"] == "create_decision_with_initiative" for a in actions)
