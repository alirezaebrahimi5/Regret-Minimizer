import json
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import ProductEvent


def _parse_dt(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


async def ingest_events(db: AsyncSession, user_id: str, events: list[dict]) -> int:
    inserted = 0
    for raw in events:
        name = str(raw.get("name", "")).strip()
        if not name:
            continue
        props = raw.get("properties") or {}
        created_at_str = raw.get("created_at")
        created_at = _parse_dt(created_at_str) if created_at_str else datetime.now(UTC)
        db.add(
            ProductEvent(
                user_id=user_id,
                event_name=name,
                properties_json=json.dumps(props),
                created_at=created_at,
            )
        )
        inserted += 1
    if inserted:
        await db.commit()
    return inserted


async def summarize_events(db: AsyncSession, user_id: str) -> dict[str, int]:
    stmt = (
        select(ProductEvent.event_name, func.count())
        .where(ProductEvent.user_id == user_id)
        .group_by(ProductEvent.event_name)
    )
    rows = (await db.execute(stmt)).all()
    counts = {name: count for name, count in rows}
    summary = {
        "signup": counts.get("signup", 0),
        "login": counts.get("login", 0),
        "decision_created": counts.get("decision_created", 0),
        "decision_committed": counts.get("decision_committed", 0),
        "outcome_logged": counts.get("outcome_logged", 0),
        "onboarding_completed": counts.get("onboarding_completed", 0),
        "export_backup": counts.get("export_backup", 0),
    }
    summary["total"] = sum(summary.values())
    return summary
