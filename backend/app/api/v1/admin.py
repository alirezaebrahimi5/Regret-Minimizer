from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db.database import get_db
from app.deps.admin import get_current_admin
from app.models.tables import User
from app.schemas.admin import (
    AdminDailyMetric,
    AdminEventsResponse,
    AdminOverviewResponse,
    AdminSystemResponse,
    AdminUpdateUserRequest,
    AdminUsersResponse,
)
from app.services.admin_service import (
    delete_user,
    get_admin_overview,
    get_daily_metrics,
    list_events,
    list_users,
    update_user_admin,
)
from app.services.auth_service import user_public

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/analytics/overview", response_model=AdminOverviewResponse)
async def admin_overview(
    _admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminOverviewResponse:
    data = await get_admin_overview(db)
    return AdminOverviewResponse(**data)


@router.get("/analytics/daily", response_model=list[AdminDailyMetric])
async def admin_daily_metrics(
    days: int = Query(default=14, ge=7, le=90),
    _admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> list[AdminDailyMetric]:
    rows = await get_daily_metrics(db, days)
    return [AdminDailyMetric(**row) for row in rows]


@router.get("/users", response_model=AdminUsersResponse)
async def admin_list_users(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    search: str = Query(default=""),
    _admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminUsersResponse:
    users, total = await list_users(db, page, limit, search)
    return AdminUsersResponse(users=users, total=total, page=page, limit=limit)


@router.patch("/users/{user_id}")
async def admin_update_user(
    user_id: str,
    body: AdminUpdateUserRequest,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if user_id == admin.id and body.role == "user":
        raise HTTPException(status_code=400, detail="Cannot demote yourself")
    updated = await update_user_admin(
        db,
        user_id,
        plan=body.plan,
        role=body.role,
        display_name=body.display_name,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="User not found")
    return {"user": user_public(updated)}


@router.delete("/users/{user_id}")
async def admin_delete_user(
    user_id: str,
    admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    deleted = await delete_user(db, user_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="User not found")
    return {"status": "deleted"}


@router.get("/events", response_model=AdminEventsResponse)
async def admin_list_events(
    limit: int = Query(default=50, ge=1, le=200),
    _admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminEventsResponse:
    events, total = await list_events(db, limit)
    return AdminEventsResponse(events=events, total=total)


@router.get("/system", response_model=AdminSystemResponse)
async def admin_system(_admin: User = Depends(get_current_admin)) -> AdminSystemResponse:
    return AdminSystemResponse(
        dev_mode=settings.dev_mode,
        app_name=settings.app_name,
        database_url=settings.database_url.split("///")[-1],
        admin_emails_configured=len(settings.admin_emails),
    )
