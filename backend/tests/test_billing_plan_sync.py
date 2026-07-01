import pytest


@pytest.mark.asyncio
async def test_confirm_checkout_updates_user_plan(client):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": f"billing-{id(client)}@example.com",
            "password": "password123",
            "display_name": "Billing",
        },
    )
    assert reg.status_code == 200
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    confirm = await client.post(
        "/api/v1/billing/confirm-checkout",
        json={"plan": "business", "session_id": "mock_session"},
        headers=headers,
    )
    assert confirm.status_code == 200
    assert confirm.json()["user"]["plan"] == "business"

    me = await client.get("/api/v1/auth/me", headers=headers)
    assert me.json()["plan"] == "business"


@pytest.mark.asyncio
async def test_stripe_webhook_updates_plan(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "dev_mode", True)
    monkeypatch.setattr(settings, "stripe_webhook_secret", None)

    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": f"webhook-{id(client)}@example.com",
            "password": "password123",
            "display_name": "Hook",
        },
    )
    user_id = reg.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    payload = {
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "metadata": {"plan": "premium", "user_id": user_id},
            }
        },
    }
    webhook = await client.post("/api/v1/billing/webhook", json=payload)
    assert webhook.status_code == 200
    assert webhook.json()["status"] == "plan_updated"

    me = await client.get("/api/v1/auth/me", headers=headers)
    assert me.json()["plan"] == "premium"
