from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.deps.auth import get_current_user
from app.models.tables import User
from app.schemas.community import (
    CommunityIngestRequest,
    CommunityIngestResponse,
    CommunityInsightsResponse,
)
from app.services.community_service import get_insights, ingest_outcomes

router = APIRouter(prefix="/community", tags=["community"])


@router.post("/outcomes", response_model=CommunityIngestResponse)
async def submit_outcomes(
    body: CommunityIngestRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommunityIngestResponse:
    ingested, skipped = await ingest_outcomes(db, user.id, body.outcomes)
    return CommunityIngestResponse(ingested=ingested, skipped=skipped)


@router.get("/insights", response_model=CommunityInsightsResponse)
async def community_insights(
    category: str = Query(default="Career"),
    scenarios: str | None = Query(default=None, description="Comma-separated scenario labels"),
    _user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommunityInsightsResponse:
    labels = [s.strip() for s in scenarios.split(",") if s.strip()] if scenarios else None
    data = await get_insights(db, category, labels)
    return CommunityInsightsResponse(**data)
