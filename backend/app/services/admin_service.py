import json
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.tables import DecisionRecord, ProductEvent, User


async def get_admin_overview(db: AsyncSession) -> dict:
    now = datetime.now(UTC)
    week_ago = now - timedelta(days=7)

    total_users = await db.scalar(select(func.count()).select_from(User)) or 0
    total_admins = await db.scalar(select(func.count()).select_from(User).where(User.role == "admin")) or 0
    total_decisions = await db.scalar(
        select(func.count()).select_from(DecisionRecord).where(DecisionRecord.deleted.is_(False))
    ) or 0
    total_deleted = await db.scalar(
        select(func.count()).select_from(DecisionRecord).where(DecisionRecord.deleted.is_(True))
    ) or 0
    total_events = await db.scalar(select(func.count()).select_from(ProductEvent)) or 0
    users_last_7 = await db.scalar(
        select(func.count()).select_from(User).where(User.created_at >= week_ago)
    ) or 0
    events_last_7 = await db.scalar(
        select(func.count()).select_from(ProductEvent).where(ProductEvent.created_at >= week_ago)
    ) or 0

    plan_rows = (await db.execute(select(User.plan, func.count()).group_by(User.plan))).all()
    plan_breakdown = {plan: count for plan, count in plan_rows}

    event_rows = (
        await db.execute(select(ProductEvent.event_name, func.count()).group_by(ProductEvent.event_name))
    ).all()
    event_breakdown = {name: count for name, count in event_rows}

    return {
        "total_users": total_users,
        "total_admins": total_admins,
        "total_decisions": total_decisions,
        "total_deleted_decisions": total_deleted,
        "total_events": total_events,
        "users_last_7_days": users_last_7,
        "events_last_7_days": events_last_7,
        "plan_breakdown": plan_breakdown,
        "event_breakdown": event_breakdown,
    }


async def get_daily_metrics(db: AsyncSession, days: int = 14) -> list[dict]:
    now = datetime.now(UTC)
    start = now - timedelta(days=days - 1)

    users = (
        await db.scalars(select(User).where(User.created_at >= start.replace(hour=0, minute=0, second=0)))
    ).all()
    events = (
        await db.scalars(select(ProductEvent).where(ProductEvent.created_at >= start.replace(hour=0, minute=0, second=0)))
    ).all()

    buckets: dict[str, dict[str, int]] = {}
    for i in range(days):
        day = (start + timedelta(days=i)).date().isoformat()
        buckets[day] = {"date": day, "signups": 0, "events": 0}

    for user in users:
        day = user.created_at.date().isoformat()
        if day in buckets:
            buckets[day]["signups"] += 1

    for event in events:
        day = event.created_at.date().isoformat()
        if day in buckets:
            buckets[day]["events"] += 1

    return [buckets[k] for k in sorted(buckets.keys())]


async def list_users(
    db: AsyncSession,
    page: int = 1,
    limit: int = 20,
    search: str = "",
) -> tuple[list[dict], int]:
    limit = min(max(limit, 1), 100)
    page = max(page, 1)
    offset = (page - 1) * limit

    stmt = select(User)
    count_stmt = select(func.count()).select_from(User)
    if search.strip():
        term = f"%{search.strip().lower()}%"
        filter_expr = func.lower(User.email).like(term) | func.lower(User.display_name).like(term)
        stmt = stmt.where(filter_expr)
        count_stmt = count_stmt.where(filter_expr)

    total = await db.scalar(count_stmt) or 0
    rows = (await db.scalars(stmt.order_by(User.created_at.desc()).offset(offset).limit(limit))).all()

    result = []
    for user in rows:
        decision_count = await db.scalar(
            select(func.count())
            .select_from(DecisionRecord)
            .where(DecisionRecord.user_id == user.id, DecisionRecord.deleted.is_(False))
        ) or 0
        event_count = await db.scalar(
            select(func.count()).select_from(ProductEvent).where(ProductEvent.user_id == user.id)
        ) or 0
        result.append(
            {
                "id": user.id,
                "email": user.email,
                "display_name": user.display_name,
                "plan": user.plan,
                "role": user.role,
                "created_at": user.created_at.isoformat(),
                "decision_count": decision_count,
                "event_count": event_count,
            }
        )

    return result, total


async def update_user_admin(
    db: AsyncSession,
    user_id: str,
    *,
    plan: str | None = None,
    role: str | None = None,
    display_name: str | None = None,
) -> User | None:
    user = await db.scalar(select(User).where(User.id == user_id))
    if not user:
        return None
    if plan is not None:
        user.plan = plan
    if role is not None:
        user.role = role
    if display_name is not None:
        user.display_name = display_name.strip()
    await db.commit()
    await db.refresh(user)
    return user


async def delete_user(db: AsyncSession, user_id: str) -> bool:
    user = await db.scalar(select(User).where(User.id == user_id))
    if not user:
        return False
    await db.delete(user)
    await db.commit()
    return True


async def list_events(db: AsyncSession, limit: int = 50) -> tuple[list[dict], int]:
    limit = min(max(limit, 1), 200)
    total = await db.scalar(select(func.count()).select_from(ProductEvent)) or 0
    rows = (
        await db.execute(
            select(ProductEvent, User.email)
            .join(User, User.id == ProductEvent.user_id)
            .order_by(ProductEvent.created_at.desc())
            .limit(limit)
        )
    ).all()

    events = []
    for event, email in rows:
        try:
            props = json.loads(event.properties_json)
        except json.JSONDecodeError:
            props = {}
        events.append(
            {
                "id": event.id,
                "user_id": event.user_id,
                "user_email": email,
                "event_name": event.event_name,
                "properties": props,
                "created_at": event.created_at.isoformat(),
            }
        )
    return events, total
