import pytest


@pytest.mark.asyncio
async def test_health(client):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_simulation_run(client):
    payload = {
        "criteria": [
            {"id": "c1", "name": "Financial", "weight": 4},
            {"id": "c2", "name": "Balance", "weight": 5},
        ],
        "scenarios": [
            {"id": "s1", "name": "Stay", "scores": {"c1": 5, "c2": 8}},
            {"id": "s2", "name": "Leave", "scores": {"c1": 8, "c2": 3}},
        ],
        "runs": 500,
    }
    response = await client.post("/api/v1/simulations/run", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert len(data["regret_scores"]) == 2
    assert data["best_option_id"] in {"s1", "s2"}
    assert data["runs"] == 500
    assert len(data["sensitivity"]) == 2


@pytest.mark.asyncio
async def test_simulation_rejects_empty(client):
    response = await client.post("/api/v1/simulations/run", json={"criteria": [], "scenarios": []})
    assert response.status_code == 422
