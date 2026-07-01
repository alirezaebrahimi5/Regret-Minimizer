"""Server-backed read-only decision share links."""

from __future__ import annotations

import json
import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.tables import ShareLink


def _generate_token() -> str:
    return secrets.token_urlsafe(18)[:32]


def _share_url(token: str) -> str:
    return f"{settings.app_url.rstrip('/')}/share/{token}"


async def create_share_link(
    db: AsyncSession,
    user_id: str,
    decision_id: str,
    title: str,
    payload: dict,
    expires_days: int = 30,
) -> ShareLink:
    token = _generate_token()
    now = datetime.now(UTC)
    link = ShareLink(
        token=token,
        user_id=user_id,
        decision_id=decision_id,
        title=title[:200],
        payload_json=json.dumps(payload),
        expires_at=now + timedelta(days=expires_days),
        created_at=now,
        revoked=False,
    )
    db.add(link)
    await db.commit()
    await db.refresh(link)
    return link


async def list_share_links(db: AsyncSession, user_id: str) -> list[dict]:
    rows = (
        await db.scalars(
            select(ShareLink)
            .where(ShareLink.user_id == user_id, ShareLink.revoked.is_(False))
            .order_by(ShareLink.created_at.desc())
        )
    ).all()
    return [_link_summary(link) for link in rows]


async def get_share_by_token(db: AsyncSession, token: str) -> dict | None:
    link = await db.scalar(select(ShareLink).where(ShareLink.token == token, ShareLink.revoked.is_(False)))
    if not link:
        return None
    if link.expires_at.replace(tzinfo=UTC) < datetime.now(UTC):
        return None
    return {
        "token": link.token,
        "decision_id": link.decision_id,
        "title": link.title,
        "payload": json.loads(link.payload_json),
        "created_at": link.created_at.isoformat(),
        "expires_at": link.expires_at.isoformat(),
    }


async def revoke_share_link(db: AsyncSession, user_id: str, token: str) -> bool:
    link = await db.scalar(
        select(ShareLink).where(ShareLink.token == token, ShareLink.user_id == user_id)
    )
    if not link:
        return False
    link.revoked = True
    await db.commit()
    return True


def _link_summary(link: ShareLink) -> dict:
    return {
        "token": link.token,
        "decision_id": link.decision_id,
        "title": link.title,
        "created_at": link.created_at.isoformat(),
        "expires_at": link.expires_at.isoformat(),
        "revoked": link.revoked,
        "share_url": _share_url(link.token),
    }
