import pytest


async def _register(client, email: str = "shares@test.com") -> str:
    resp = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "secret123", "display_name": "Tester"},
    )
    assert resp.status_code == 200
    return resp.json()["access_token"]


@pytest.mark.asyncio
async def test_share_create_and_public_read(client):
    token = await _register(client)
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "decision_id": "dec-1",
        "title": "Stay vs Leave",
        "payload": {"id": "dec-1", "title": "Stay vs Leave", "category": "Career", "scenarios": []},
        "expires_days": 7,
    }
    create = await client.post("/api/v1/shares", json=payload, headers=headers)
    assert create.status_code == 200
    share = create.json()
    assert share["token"]
    assert share["share_url"].endswith(f"/share/{share['token']}")

    public = await client.get(f"/api/v1/shares/{share['token']}")
    assert public.status_code == 200
    data = public.json()
    assert data["title"] == "Stay vs Leave"
    assert data["payload"]["id"] == "dec-1"


@pytest.mark.asyncio
async def test_share_revoke(client):
    token = await _register(client, "revoke@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    create = await client.post(
        "/api/v1/shares",
        json={
            "decision_id": "dec-2",
            "title": "Test",
            "payload": {"id": "dec-2", "title": "Test"},
        },
        headers=headers,
    )
    share_token = create.json()["token"]
    delete = await client.delete(f"/api/v1/shares/{share_token}", headers=headers)
    assert delete.status_code == 200
    public = await client.get(f"/api/v1/shares/{share_token}")
    assert public.status_code == 404


@pytest.mark.asyncio
async def test_reminders_process_with_committed_decision(client):
    token = await _register(client, "remind@test.com")
    headers = {"Authorization": f"Bearer {token}"}

    old_commit = "2020-01-01T00:00:00+00:00"
    decision = {
        "id": "dec-old",
        "title": "Old career choice",
        "status": "decided",
        "predictionSnapshot": {
            "committedAt": old_commit,
            "chosenScenarioId": "s1",
            "chosenScenarioName": "Leave",
            "predictedRegret": 40,
            "bestScenarioId": "s1",
            "bestScenarioName": "Leave",
            "bestPredictedRegret": 40,
            "followedRecommendation": True,
        },
        "outcomeCheckIns": [],
        "updatedAt": old_commit,
    }
    push = await client.post(
        "/api/v1/sync/decisions",
        json={"decisions": [decision]},
        headers=headers,
    )
    assert push.status_code == 200

    process = await client.post("/api/v1/reminders/process", headers=headers)
    assert process.status_code == 200
    data = process.json()
    assert data["due_count"] >= 1
    assert data["sent"] >= 1

    again = await client.post("/api/v1/reminders/process", headers=headers)
    assert again.json()["sent"] == 0
    assert again.json()["skipped"] >= 1


@pytest.mark.asyncio
async def test_email_reminders_preference(client):
    token = await _register(client, "prefs@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    patch = await client.patch(
        "/api/v1/auth/preferences",
        json={"email_reminders_enabled": False},
        headers=headers,
    )
    assert patch.status_code == 200
    assert patch.json()["email_reminders_enabled"] is False

    me = await client.get("/api/v1/auth/me", headers=headers)
    assert me.json()["email_reminders_enabled"] is False
