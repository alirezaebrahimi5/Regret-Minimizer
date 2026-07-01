import pytest


async def _register(client, email: str = "community@test.com") -> str:
    resp = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "secret123", "display_name": "Tester"},
    )
    assert resp.status_code == 200
    return resp.json()["access_token"]


@pytest.mark.asyncio
async def test_community_insights_seeded_career(client):
    token = await _register(client)
    response = await client.get(
        "/api/v1/community/insights",
        params={"category": "Career"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["category"] == "Career"
    assert data["total_samples"] >= 12
    assert len(data["insights"]) >= 3
    assert data["source"] in ("community_seed", "community")
    first = data["insights"][0]
    assert "median_regret" in first
    assert first["sample_size"] >= 1


@pytest.mark.asyncio
async def test_community_ingest_and_dedupe(client):
    token = await _register(client, "ingest@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "outcomes": [
            {
                "category": "Career",
                "scenario_label": "Accept New Offer",
                "predicted_regret": 40,
                "actual_regret": 35,
                "delta": 5,
                "satisfaction": 8,
                "followed_recommendation": True,
                "period": "90d",
            }
        ]
    }
    first = await client.post("/api/v1/community/outcomes", json=payload, headers=headers)
    assert first.status_code == 200
    assert first.json()["ingested"] == 1

    second = await client.post("/api/v1/community/outcomes", json=payload, headers=headers)
    assert second.status_code == 200
    assert second.json()["skipped"] == 1

    insights = await client.get(
        "/api/v1/community/insights",
        params={"category": "Career", "scenarios": "Accept New Offer"},
        headers=headers,
    )
    assert insights.status_code == 200
    assert insights.json()["source"] == "community"
