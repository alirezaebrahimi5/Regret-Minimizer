from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.deps.auth import get_current_user
from app.models.tables import User
from app.schemas.shares import ShareCreateRequest, ShareLinkPublic, ShareLinkSummary, ShareListResponse
from app.services.share_service import _link_summary, create_share_link, get_share_by_token, list_share_links, revoke_share_link

router = APIRouter(prefix="/shares", tags=["shares"])


@router.post("", response_model=ShareLinkSummary)
async def create_share(
    body: ShareCreateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ShareLinkSummary:
    link = await create_share_link(
        db,
        user.id,
        body.decision_id,
        body.title,
        body.payload,
        body.expires_days,
    )
    return ShareLinkSummary(**_link_summary(link))


@router.get("", response_model=ShareListResponse)
async def list_shares(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ShareListResponse:
    shares = await list_share_links(db, user.id)
    return ShareListResponse(shares=[ShareLinkSummary(**s) for s in shares])


@router.get("/{token}", response_model=ShareLinkPublic)
async def read_share(
    token: str,
    db: AsyncSession = Depends(get_db),
) -> ShareLinkPublic:
    data = await get_share_by_token(db, token)
    if not data:
        raise HTTPException(status_code=404, detail="Share link not found or expired")
    return ShareLinkPublic(**data)


@router.delete("/{token}")
async def delete_share(
    token: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    ok = await revoke_share_link(db, user.id, token)
    if not ok:
        raise HTTPException(status_code=404, detail="Share link not found")
    return {"status": "revoked"}
