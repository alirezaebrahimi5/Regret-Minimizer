import hashlib
import hmac
import json
import time

import pytest


async def _register(client, email: str) -> tuple[str, str]:
    resp = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "secret123", "display_name": "Tester"},
    )
    assert resp.status_code == 200
    data = resp.json()
    return data["access_token"], data["user"]["id"]


def _stripe_sig(payload: bytes, secret: str) -> str:
    ts = int(time.time())
    signed = f"{ts}.{payload.decode()}"
    sig = hmac.new(secret.encode(), signed.encode(), hashlib.sha256).hexdigest()
    return f"t={ts},v1={sig}"


@pytest.mark.asyncio
async def test_new_user_defaults_to_free_plan(client):
    reg = await client.post(
        "/api/v1/auth/register",
        json={"email": f"free-{id(client)}@test.com", "password": "secret123", "display_name": "F"},
    )
    assert reg.status_code == 200
    assert reg.json()["user"]["plan"] == "free"


@pytest.mark.asyncio
async def test_billing_limits_free_tier(client):
    token, _ = await _register(client, f"limits-{id(client)}@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    limits = await client.get("/api/v1/billing/limits", headers=headers)
    assert limits.status_code == 200
    data = limits.json()
    assert data["plan"] == "free"
    assert data["decision_limit"] == 3
    assert data["can_create"] is True


@pytest.mark.asyncio
async def test_free_tier_sync_push_blocked_at_fourth_decision(client):
    token, _ = await _register(client, f"cap-{id(client)}@test.com")
    headers = {"Authorization": f"Bearer {token}"}

    def make_decision(n: int) -> dict:
        return {
            "id": f"dec-{n}",
            "title": f"Decision {n}",
            "category": "Career",
            "status": "draft",
            "criteria": [],
            "scenarios": [],
            "updatedAt": f"2026-06-0{n}T00:00:00+00:00",
        }

    for n in range(1, 4):
        push = await client.post(
            "/api/v1/sync/decisions",
            json={"decisions": [make_decision(n)]},
            headers=headers,
        )
        assert push.status_code == 200

    blocked = await client.post(
        "/api/v1/sync/decisions",
        json={"decisions": [make_decision(4)]},
        headers=headers,
    )
    assert blocked.status_code == 403
    assert "Free plan" in blocked.json()["detail"]


@pytest.mark.asyncio
async def test_stripe_webhook_requires_signature_in_production(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "dev_mode", False)
    monkeypatch.setattr(settings, "stripe_webhook_secret", "whsec_test_secret")

    payload = json.dumps({"type": "ping"}).encode()
    resp = await client.post(
        "/api/v1/billing/webhook",
        content=payload,
        headers={"Content-Type": "application/json"},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_stripe_webhook_valid_signature_updates_plan(client, monkeypatch):
    from app.config import settings

    secret = "whsec_test_secret"
    monkeypatch.setattr(settings, "dev_mode", False)
    monkeypatch.setattr(settings, "stripe_webhook_secret", secret)

    token, user_id = await _register(client, f"wh-{id(client)}@test.com")
    headers = {"Authorization": f"Bearer {token}"}

    payload_dict = {
        "type": "checkout.session.completed",
        "data": {"object": {"metadata": {"plan": "premium", "user_id": user_id}}},
    }
    payload = json.dumps(payload_dict).encode()
    sig = _stripe_sig(payload, secret)

    webhook = await client.post(
        "/api/v1/billing/webhook",
        content=payload,
        headers={"Content-Type": "application/json", "Stripe-Signature": sig},
    )
    assert webhook.status_code == 200
    assert webhook.json()["status"] == "plan_updated"

    me = await client.get("/api/v1/auth/me", headers=headers)
    assert me.json()["plan"] == "premium"


@pytest.mark.asyncio
async def test_stripe_webhook_unsigned_allowed_in_dev_mode(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "dev_mode", True)
    monkeypatch.setattr(settings, "stripe_webhook_secret", None)

    token, user_id = await _register(client, f"devwh-{id(client)}@test.com")
    headers = {"Authorization": f"Bearer {token}"}

    payload = {
        "type": "checkout.session.completed",
        "data": {"object": {"metadata": {"plan": "business", "user_id": user_id}}},
    }
    webhook = await client.post("/api/v1/billing/webhook", json=payload)
    assert webhook.status_code == 200
    assert webhook.json()["status"] == "plan_updated"

    me = await client.get("/api/v1/auth/me", headers=headers)
    assert me.json()["plan"] == "business"
