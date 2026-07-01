import pytest


@pytest.mark.asyncio
async def test_metrics_ingest_and_summary(client):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": f"metrics-{id(client)}@example.com",
            "password": "password123",
            "display_name": "Metrics",
        },
    )
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    ingest = await client.post(
        "/api/v1/metrics/events",
        json={
            "events": [
                {"name": "decision_created", "properties": {}, "created_at": "2026-06-28T12:00:00Z"},
                {"name": "decision_committed", "properties": {"id": "d1"}, "created_at": "2026-06-28T12:01:00Z"},
            ]
        },
        headers=headers,
    )
    assert ingest.status_code == 200
    assert ingest.json()["ingested"] == 2

    summary = await client.get("/api/v1/metrics/summary", headers=headers)
    assert summary.status_code == 200
    data = summary.json()
    assert data["decision_created"] == 1
    assert data["decision_committed"] == 1
    assert data["total"] == 2
