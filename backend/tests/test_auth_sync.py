import pytest


@pytest.mark.asyncio
async def test_register_login_sync_outcomes(client):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": f"sync-{id(client)}@example.com",
            "password": "password123",
            "display_name": "Sync",
        },
    )
    assert reg.status_code == 200
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    decision = {
        "id": "dec-1",
        "title": "Job change",
        "context": "Stay or leave",
        "category": "Career",
        "status": "decided",
        "criteria": [],
        "scenarios": [],
        "journalEntry": "",
        "moodEntries": [],
        "outcomeCheckIns": [
            {
                "id": "o1",
                "period": "90d",
                "actualRegret": 30,
                "satisfaction": 8,
                "note": "Good choice",
                "createdAt": "2026-01-01T00:00:00Z",
            }
        ],
        "predictionSnapshot": {
            "committedAt": "2025-10-01T00:00:00Z",
            "chosenScenarioId": "s1",
            "chosenScenarioName": "Leave",
            "predictedRegret": 25,
            "bestScenarioId": "s1",
            "bestScenarioName": "Leave",
            "bestPredictedRegret": 25,
            "followedRecommendation": True,
        },
        "createdAt": "2025-09-01T00:00:00Z",
        "updatedAt": "2026-01-02T00:00:00Z",
    }

    push = await client.post("/api/v1/sync/decisions", json={"decisions": [decision]}, headers=headers)
    assert push.status_code == 200
    assert push.json()["created"] == 1

    pull = await client.get("/api/v1/sync/decisions", headers=headers)
    assert pull.status_code == 200
    assert len(pull.json()["decisions"]) == 1

    summary = await client.get("/api/v1/outcomes/summary", headers=headers)
    assert summary.status_code == 200
    data = summary.json()
    assert data["decisions_with_outcomes"] == 1
    assert data["accuracy_score"] == 95
