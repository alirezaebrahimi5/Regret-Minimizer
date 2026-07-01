from pydantic import BaseModel, Field


class MetricEventIn(BaseModel):
    name: str = Field(max_length=64)
    properties: dict = Field(default_factory=dict)
    created_at: str


class MetricsIngestRequest(BaseModel):
    events: list[MetricEventIn] = Field(default_factory=list, max_length=100)


class MetricsSummaryResponse(BaseModel):
    signup: int = 0
    login: int = 0
    decision_created: int = 0
    decision_committed: int = 0
    outcome_logged: int = 0
    onboarding_completed: int = 0
    export_backup: int = 0
    total: int = 0
