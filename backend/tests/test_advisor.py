import pytest


@pytest.mark.asyncio
async def test_advisor_chat_creates_decision_action(client):
    payload = {
        "message": "Should I leave my job for a startup offer?",
        "plan": "premium",
        "decision_summaries": [],
    }
    response = await client.post("/api/v1/advisor/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "local"
    assert "reply" in data and len(data["reply"]) > 10
    assert any(a["type"] == "create_decision" for a in data["actions"])


@pytest.mark.asyncio
async def test_advisor_remembers_fact(client):
    payload = {
        "message": "Remember that I value work-life balance over money",
        "plan": "premium",
    }
    response = await client.post("/api/v1/advisor/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert any(a["type"] == "add_memory" for a in data["actions"])


@pytest.mark.asyncio
async def test_advisor_business_initiative(client):
    payload = {
        "message": "Help us prioritize our Q3 product roadmap initiatives",
        "plan": "business",
        "business_profile": {"organization_name": "Acme", "strategic_themes": ["growth"]},
    }
    response = await client.post("/api/v1/advisor/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert any(a["type"] == "create_initiative" for a in data["actions"])


@pytest.mark.asyncio
async def test_advisor_free_plan_gate(client):
    response = await client.post(
        "/api/v1/advisor/chat",
        json={"message": "Help me decide", "plan": "free"},
    )
    assert response.status_code == 200
    assert "Premium" in response.json()["reply"]
