import json
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.plan_limits import PlanLimitExceeded, validate_push_against_limit
from app.models.tables import DecisionRecord, User, UserProfileBlob


def _parse_dt(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


async def pull_decisions(db: AsyncSession, user_id: str, since: datetime | None = None) -> list[dict]:
    stmt = select(DecisionRecord).where(DecisionRecord.user_id == user_id)
    if since:
        stmt = stmt.where(DecisionRecord.updated_at > since)
    rows = (await db.scalars(stmt)).all()
    result = []
    for row in rows:
        payload = json.loads(row.payload_json)
        payload["_sync"] = {
            "decision_id": row.decision_id,
            "updated_at": row.updated_at.isoformat(),
            "deleted": row.deleted,
        }
        result.append(payload)
    return result


async def push_decisions(
    db: AsyncSession,
    user_id: str,
    decisions: list[dict],
    *,
    user_plan: str | None = None,
) -> dict[str, int]:
    if user_plan is not None:
        await validate_push_against_limit(db, user_id, user_plan, decisions)

    created = updated = skipped = 0

    for raw in decisions:
        decision_id = str(raw.get("id", ""))
        if not decision_id:
            continue
        updated_at_str = raw.get("updatedAt") or raw.get("updated_at")
        if not updated_at_str:
            continue
        incoming_updated = _parse_dt(updated_at_str)
        deleted = bool(raw.get("_deleted", False))

        existing = await db.scalar(
            select(DecisionRecord).where(
                DecisionRecord.user_id == user_id,
                DecisionRecord.decision_id == decision_id,
            )
        )

        clean = {k: v for k, v in raw.items() if k not in ("_deleted", "_sync")}
        payload_json = json.dumps(clean)

        if existing:
            if incoming_updated <= existing.updated_at and not deleted:
                skipped += 1
                continue
            existing.payload_json = payload_json
            existing.updated_at = incoming_updated
            existing.deleted = deleted
            updated += 1
        else:
            db.add(
                DecisionRecord(
                    user_id=user_id,
                    decision_id=decision_id,
                    payload_json=payload_json,
                    updated_at=incoming_updated,
                    deleted=deleted,
                )
            )
            created += 1

    await db.commit()
    return {"created": created, "updated": updated, "skipped": skipped}


async def get_profile_blob(db: AsyncSession, user_id: str) -> dict | None:
    row = await db.scalar(select(UserProfileBlob).where(UserProfileBlob.user_id == user_id))
    if not row:
        return None
    return {"payload": json.loads(row.payload_json), "updated_at": row.updated_at.isoformat()}


async def save_profile_blob(db: AsyncSession, user_id: str, payload: dict, updated_at: datetime) -> None:
    row = await db.scalar(select(UserProfileBlob).where(UserProfileBlob.user_id == user_id))
    payload_json = json.dumps(payload)
    if row:
        if updated_at <= row.updated_at:
            return
        row.payload_json = payload_json
        row.updated_at = updated_at
    else:
        db.add(UserProfileBlob(user_id=user_id, payload_json=payload_json, updated_at=updated_at))
    await db.commit()
