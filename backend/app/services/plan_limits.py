"""Plan tier limits — free tier decision cap."""

from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import DecisionRecord, User

FREE_DECISION_LIMIT = 3


def decision_limit_for_plan(plan: str) -> int | None:
    if plan == "free":
        return FREE_DECISION_LIMIT
    return None


async def count_active_decisions(db: AsyncSession, user_id: str) -> int:
    count = await db.scalar(
        select(func.count())
        .select_from(DecisionRecord)
        .where(DecisionRecord.user_id == user_id, DecisionRecord.deleted.is_(False))
    )
    return int(count or 0)


async def get_plan_limits(db: AsyncSession, user: User) -> dict:
    count = await count_active_decisions(db, user.id)
    limit = decision_limit_for_plan(user.plan)
    can_create = limit is None or count < limit
    return {
        "plan": user.plan,
        "decision_count": count,
        "decision_limit": limit,
        "can_create": can_create,
    }


async def validate_push_against_limit(
    db: AsyncSession, user_id: str, plan: str, decisions: list[dict]
) -> None:
    limit = decision_limit_for_plan(plan)
    if limit is None:
        return

    existing_rows = (
        await db.scalars(select(DecisionRecord).where(DecisionRecord.user_id == user_id))
    ).all()
    active_ids = {row.decision_id for row in existing_rows if not row.deleted}
    projected = len(active_ids)

    for raw in decisions:
        decision_id = str(raw.get("id", ""))
        if not decision_id:
            continue
        deleted = bool(raw.get("_deleted", False))
        if deleted:
            if decision_id in active_ids:
                projected -= 1
                active_ids.discard(decision_id)
            continue
        if decision_id not in active_ids:
            projected += 1
            active_ids.add(decision_id)
            if projected > limit:
                raise PlanLimitExceeded(
                    f"Free plan is limited to {limit} decision workspaces. Upgrade to Premium for unlimited."
                )


class PlanLimitExceeded(Exception):
    pass
