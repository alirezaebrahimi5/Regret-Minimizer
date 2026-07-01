import pytest

from app.config import settings


async def _register(client, email: str, name: str = "User"):
    return await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "password123", "display_name": name},
    )


async def _auth_headers(client, email: str) -> dict:
    reg = await _register(client, email)
    assert reg.status_code == 200, reg.text
    return {"Authorization": f"Bearer {reg.json()['access_token']}"}


@pytest.mark.asyncio
async def test_admin_register_gets_admin_role(client, monkeypatch):
    monkeypatch.setattr(settings, "admin_emails", ["admin@example.com"])
    reg = await _register(client, "admin@example.com", "Admin")
    assert reg.status_code == 200
    assert reg.json()["user"]["role"] == "admin"


@pytest.mark.asyncio
async def test_non_admin_forbidden(client, monkeypatch):
    monkeypatch.setattr(settings, "admin_emails", ["admin@example.com"])
    headers = await _auth_headers(client, f"user-{id(client)}@example.com")
    overview = await client.get("/api/v1/admin/analytics/overview", headers=headers)
    assert overview.status_code == 403


@pytest.mark.asyncio
async def test_admin_overview_and_user_management(client, monkeypatch):
    admin_email = f"admin-{id(client)}@example.com"
    monkeypatch.setattr(settings, "admin_emails", [admin_email])

    admin_headers = await _auth_headers(client, admin_email)
    await _auth_headers(client, f"member-{id(client)}@example.com")

    overview = await client.get("/api/v1/admin/analytics/overview", headers=admin_headers)
    assert overview.status_code == 200
    assert overview.json()["total_users"] >= 2

    users_resp = await client.get("/api/v1/admin/users", headers=admin_headers)
    assert users_resp.status_code == 200
    member = next(u for u in users_resp.json()["users"] if u["email"].startswith("member-"))
    user_id = member["id"]

    patch = await client.patch(
        f"/api/v1/admin/users/{user_id}",
        json={"plan": "business"},
        headers=admin_headers,
    )
    assert patch.status_code == 200
    assert patch.json()["user"]["plan"] == "business"

    daily = await client.get("/api/v1/admin/analytics/daily?days=7", headers=admin_headers)
    assert daily.status_code == 200
    assert len(daily.json()) == 7

    system = await client.get("/api/v1/admin/system", headers=admin_headers)
    assert system.status_code == 200
    assert system.json()["admin_emails_configured"] == 1
