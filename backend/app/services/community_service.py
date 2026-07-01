"""Anonymized community outcome aggregation — accountability moat v2."""

from __future__ import annotations

import hashlib
from statistics import median

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import CommunityOutcome
from app.schemas.community import CommunityInsight, OutcomeContribution

CAREER_SEED: list[dict] = [
    {"scenario_label": "Accept New Offer", "actual_regret": 34, "satisfaction": 8, "followed_recommendation": True},
    {"scenario_label": "Accept New Offer", "actual_regret": 41, "satisfaction": 7, "followed_recommendation": True},
    {"scenario_label": "Accept New Offer", "actual_regret": 29, "satisfaction": 9, "followed_recommendation": False},
    {"scenario_label": "Stay in Current Role", "actual_regret": 48, "satisfaction": 6, "followed_recommendation": False},
    {"scenario_label": "Stay in Current Role", "actual_regret": 55, "satisfaction": 5, "followed_recommendation": True},
    {"scenario_label": "Stay in Current Role", "actual_regret": 61, "satisfaction": 4, "followed_recommendation": False},
    {"scenario_label": "Take Sabbatical", "actual_regret": 27, "satisfaction": 9, "followed_recommendation": True},
    {"scenario_label": "Take Sabbatical", "actual_regret": 33, "satisfaction": 8, "followed_recommendation": False},
    {"scenario_label": "Join Early-Stage Startup", "actual_regret": 38, "satisfaction": 8, "followed_recommendation": True},
    {"scenario_label": "Join Early-Stage Startup", "actual_regret": 52, "satisfaction": 6, "followed_recommendation": False},
    {"scenario_label": "Return to Big Tech", "actual_regret": 44, "satisfaction": 7, "followed_recommendation": False},
    {"scenario_label": "Return to Big Tech", "actual_regret": 57, "satisfaction": 5, "followed_recommendation": True},
]


def _outcome_key(user_id: str, outcome: OutcomeContribution) -> str:
    raw = f"{user_id}:{outcome.category}:{outcome.scenario_label}:{outcome.period}"
    return hashlib.sha256(raw.encode()).hexdigest()[:32]


def _seed_key(category: str, scenario_label: str, idx: int) -> str:
    return hashlib.sha256(f"seed:{category}:{scenario_label}:{idx}".encode()).hexdigest()[:32]


def _confidence(sample_size: int) -> str:
    if sample_size >= 50:
        return "high"
    if sample_size >= 15:
        return "medium"
    return "low"


def _trend(scenario_median: float, category_median: float | None) -> str:
    if category_median is None:
        return "neutral"
    diff = scenario_median - category_median
    if diff <= -8:
        return "lower"
    if diff >= 8:
        return "higher"
    return "neutral"


async def ensure_seed_data(db: AsyncSession) -> None:
    count = await db.scalar(select(func.count()).select_from(CommunityOutcome))
    if count and count > 0:
        return

    for idx, row in enumerate(CAREER_SEED):
        predicted = round(row["actual_regret"] + (idx % 3) * 4 - 4, 1)
        delta = abs(predicted - row["actual_regret"])
        db.add(
            CommunityOutcome(
                outcome_key=_seed_key("Career", row["scenario_label"], idx),
                category="Career",
                scenario_label=row["scenario_label"],
                predicted_regret=predicted,
                actual_regret=float(row["actual_regret"]),
                delta=delta,
                satisfaction=row["satisfaction"],
                followed_recommendation=row["followed_recommendation"],
                period="90d",
                is_seed=True,
            )
        )
    await db.commit()


async def ingest_outcomes(
    db: AsyncSession,
    user_id: str,
    outcomes: list[OutcomeContribution],
) -> tuple[int, int]:
    ingested = 0
    skipped = 0
    for outcome in outcomes:
        key = _outcome_key(user_id, outcome)
        existing = await db.scalar(select(CommunityOutcome.id).where(CommunityOutcome.outcome_key == key))
        if existing:
            skipped += 1
            continue
        db.add(
            CommunityOutcome(
                outcome_key=key,
                category=outcome.category,
                scenario_label=outcome.scenario_label,
                predicted_regret=outcome.predicted_regret,
                actual_regret=outcome.actual_regret,
                delta=outcome.delta,
                satisfaction=outcome.satisfaction,
                followed_recommendation=outcome.followed_recommendation,
                period=outcome.period,
                is_seed=False,
            )
        )
        ingested += 1
    await db.commit()
    return ingested, skipped


async def get_insights(
    db: AsyncSession,
    category: str,
    scenario_labels: list[str] | None = None,
) -> dict:
    await ensure_seed_data(db)

    stmt = select(CommunityOutcome).where(CommunityOutcome.category == category)
    rows = (await db.scalars(stmt)).all()

    category_regrets = [r.actual_regret for r in rows]
    category_median = median(category_regrets) if category_regrets else None

    by_scenario: dict[str, list[CommunityOutcome]] = {}
    for row in rows:
        by_scenario.setdefault(row.scenario_label, []).append(row)

    labels = scenario_labels or list(by_scenario.keys())
    insights: list[CommunityInsight] = []
    user_contributed = any(not r.is_seed for r in rows)

    for label in labels:
        group = by_scenario.get(label, [])
        if not group:
            continue
        regrets = [g.actual_regret for g in group]
        sats = [g.satisfaction for g in group]
        followed = [g for g in group if g.followed_recommendation]
        med = median(regrets)
        insights.append(
            CommunityInsight(
                scenario_label=label,
                median_regret=round(med, 1),
                median_satisfaction=round(median(sats), 1),
                sample_size=len(group),
                followed_recommendation_rate=round(len(followed) / len(group), 2),
                confidence=_confidence(len(group)),
                trend=_trend(med, category_median),
            )
        )

    insights.sort(key=lambda i: i.median_regret)

    return {
        "category": category,
        "total_samples": len(rows),
        "category_median_regret": round(category_median, 1) if category_median is not None else None,
        "insights": insights,
        "source": "community" if user_contributed else "community_seed",
    }
