"""Review queue reminders — mirrors frontend review-queue logic."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.tables import ReminderLog, User
from app.services.email_service import send_email
from app.services.sync_service import pull_decisions

OUTCOME_GRACE_DAYS = 30


@dataclass
class DueReminder:
    decision_id: str
    title: str
    kind: str
    due_date: str
    overdue: bool
    days_until: int
    reason: str


def _should_send_reminder(item: DueReminder) -> bool:
    if item.overdue:
        return True
    return item.days_until <= 2


def _days_between(from_dt: datetime, to_dt: datetime) -> int:
    return (to_dt.date() - from_dt.date()).days


def compute_due_reminders(decisions: list[dict], now: datetime | None = None) -> list[DueReminder]:
    now = now or datetime.now(UTC)
    items: list[DueReminder] = []

    for d in decisions:
        if d.get("_sync", {}).get("deleted"):
            continue

        review_date = d.get("reviewDate")
        status = d.get("status")
        if review_date and status != "archived":
            due = datetime.fromisoformat(review_date.replace("Z", "+00:00"))
            days_until = _days_between(now, due)
            if days_until <= 30:
                items.append(
                    DueReminder(
                        decision_id=d.get("id", ""),
                        title=d.get("title", "Untitled"),
                        kind="scheduled_review",
                        due_date=due.date().isoformat(),
                        overdue=days_until < 0,
                        days_until=days_until,
                        reason="Scheduled review due",
                    )
                )

        if status != "decided" or not d.get("predictionSnapshot"):
            continue

        snap = d["predictionSnapshot"]
        checkins = d.get("outcomeCheckIns") or []
        committed = datetime.fromisoformat(snap["committedAt"].replace("Z", "+00:00"))
        days_since = _days_between(committed, now)
        if days_since < OUTCOME_GRACE_DAYS:
            continue

        has_recent = any(
            _days_between(datetime.fromisoformat(c["createdAt"].replace("Z", "+00:00")), now)
            <= OUTCOME_GRACE_DAYS
            for c in checkins
        )
        if has_recent:
            continue

        due = committed + timedelta(days=OUTCOME_GRACE_DAYS)
        days_until = _days_between(now, due)
        items.append(
            DueReminder(
                decision_id=d.get("id", ""),
                title=d.get("title", "Untitled"),
                kind="outcome_due",
                due_date=due.date().isoformat(),
                overdue=days_until < 0,
                days_until=days_until,
                reason="Outcome check-in due",
            )
        )

    items.sort(key=lambda i: (not i.overdue, i.due_date))
    return items


async def _already_sent(db: AsyncSession, user_id: str, item: DueReminder) -> bool:
    existing = await db.scalar(
        select(ReminderLog.id).where(
            ReminderLog.user_id == user_id,
            ReminderLog.decision_id == item.decision_id,
            ReminderLog.kind == item.kind,
            ReminderLog.due_date == item.due_date,
        )
    )
    return existing is not None


def _reminder_email(item: DueReminder, display_name: str) -> tuple[str, str, str]:
    name = display_name or "there"
    action = "log how this decision turned out" if item.kind == "outcome_due" else "complete your scheduled review"
    workspace_url = f"{settings.app_url.rstrip('/')}/workspace/{item.decision_id}?tab=journal"
    reviews_url = f"{settings.app_url.rstrip('/')}/reviews"
    subject = f"{'Overdue: ' if item.overdue else ''}Check in on \"{item.title}\""
    text = (
        f"Hi {name},\n\n"
        f"Time to stay accountable on \"{item.title}\" — {item.reason.lower()}.\n"
        f"Please {action}:\n{workspace_url}\n\n"
        f"Review queue: {reviews_url}\n\n"
        f"— Regret Minimizer"
    )
    html = f"""
    <p>Hi {name},</p>
    <p>Time to stay accountable on <strong>{item.title}</strong> — {item.reason.lower()}.</p>
    <p><a href="{workspace_url}">Open decision workspace</a> · <a href="{reviews_url}">Review queue</a></p>
    <p style="color:#666;font-size:13px">— Regret Minimizer</p>
    """
    return subject, html, text


async def process_reminders_for_user(db: AsyncSession, user: User) -> dict[str, int]:
    if not settings.reminders_enabled:
        return {"sent": 0, "skipped": 0, "due_count": 0}

    if not getattr(user, "email_reminders_enabled", True):
        return {"sent": 0, "skipped": 0, "due_count": 0}

    decisions = await pull_decisions(db, user.id)
    due_items = [i for i in compute_due_reminders(decisions) if _should_send_reminder(i)]

    sent = 0
    skipped = 0
    for item in due_items:
        if await _already_sent(db, user.id, item):
            skipped += 1
            continue
        subject, html, text = _reminder_email(item, user.display_name)
        ok = await send_email(user.email, subject, html, text)
        if not ok:
            skipped += 1
            continue
        db.add(
            ReminderLog(
                user_id=user.id,
                decision_id=item.decision_id,
                kind=item.kind,
                due_date=item.due_date,
            )
        )
        sent += 1

    if sent:
        await db.commit()

    return {"sent": sent, "skipped": skipped, "due_count": len(due_items)}
