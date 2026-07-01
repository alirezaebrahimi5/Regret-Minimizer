from pydantic import BaseModel, Field


class OutcomeContribution(BaseModel):
    category: str
    scenario_label: str
    predicted_regret: float = Field(ge=0, le=100)
    actual_regret: float = Field(ge=0, le=100)
    delta: float = Field(ge=0)
    satisfaction: int = Field(ge=1, le=10)
    followed_recommendation: bool = False
    period: str = "90d"


class CommunityIngestRequest(BaseModel):
    outcomes: list[OutcomeContribution]


class CommunityIngestResponse(BaseModel):
    ingested: int
    skipped: int


class CommunityInsight(BaseModel):
    scenario_label: str
    median_regret: float
    median_satisfaction: float
    sample_size: int
    followed_recommendation_rate: float
    confidence: str
    trend: str


class CommunityInsightsResponse(BaseModel):
    category: str
    total_samples: int
    category_median_regret: float | None
    insights: list[CommunityInsight]
    source: str
