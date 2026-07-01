from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.deps.auth import get_current_user
from app.models.tables import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.outcomes import OutcomeSummaryResponse
from app.schemas.reminders import UserPreferencesRequest
from app.schemas.sync import ProfileSyncPayload, SyncPullResponse, SyncPushRequest, SyncPushResponse
from app.services.auth_service import (
    authenticate_user,
    create_access_token,
    register_user,
    update_user_preferences,
    user_public,
)
from app.services.outcome_analytics import compute_outcome_summary
from app.services.plan_limits import PlanLimitExceeded
from app.services.sync_service import get_profile_blob, pull_decisions, push_decisions, save_profile_blob

router = APIRouter(tags=["auth-sync"])


@router.post("/auth/register", response_model=TokenResponse)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    try:
        user = await register_user(db, body.email, body.password, body.display_name)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    token = create_access_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user_public(user))


@router.post("/auth/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    user = await authenticate_user(db, body.email, body.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user_public(user))


@router.get("/auth/me")
async def me(user: User = Depends(get_current_user)) -> dict:
    return user_public(user)


@router.patch("/auth/preferences")
async def update_preferences(
    body: UserPreferencesRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    updated = await update_user_preferences(db, user.id, body.email_reminders_enabled)
    if not updated:
        raise HTTPException(status_code=404, detail="User not found")
    return user_public(updated)


@router.get("/sync/decisions", response_model=SyncPullResponse)
async def sync_pull_decisions(
    since: str | None = Query(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SyncPullResponse:
    since_dt = datetime.fromisoformat(since.replace("Z", "+00:00")) if since else None
    decisions = await pull_decisions(db, user.id, since_dt)
    return SyncPullResponse(decisions=decisions, server_time=datetime.now(UTC).isoformat())


@router.post("/sync/decisions", response_model=SyncPushResponse)
async def sync_push_decisions(
    body: SyncPushRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SyncPushResponse:
    try:
        stats = await push_decisions(db, user.id, body.decisions, user_plan=user.plan)
    except PlanLimitExceeded as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    return SyncPushResponse(**stats)


@router.get("/sync/profile")
async def sync_get_profile(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    blob = await get_profile_blob(db, user.id)
    return blob or {"payload": {}, "updated_at": None}


@router.put("/sync/profile")
async def sync_put_profile(
    body: ProfileSyncPayload,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    updated_at = datetime.fromisoformat(body.updated_at.replace("Z", "+00:00"))
    await save_profile_blob(db, user.id, body.payload, updated_at)
    return {"status": "saved"}


@router.get("/outcomes/summary", response_model=OutcomeSummaryResponse)
async def outcomes_summary(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> OutcomeSummaryResponse:
    decisions = await pull_decisions(db, user.id)
    clean = [d for d in decisions if not d.get("_sync", {}).get("deleted")]
    for d in clean:
        d.pop("_sync", None)
    summary = compute_outcome_summary(clean)
    return OutcomeSummaryResponse(**summary)
