from pydantic import BaseModel, Field


class CriterionInput(BaseModel):
    id: str
    name: str = ""
    weight: int = Field(ge=1, le=5, default=3)


class ScenarioInput(BaseModel):
    id: str
    name: str = ""
    scores: dict[str, int] = Field(default_factory=dict)


class SimulationRequest(BaseModel):
    criteria: list[CriterionInput] = Field(min_length=1)
    scenarios: list[ScenarioInput] = Field(min_length=1)
    runs: int = Field(default=2000, ge=100, le=5000)


class RegretScore(BaseModel):
    id: str
    name: str
    regret_score: int
    raw_total: float
    mean_regret: float
    p10: float
    p50: float
    p90: float


class SensitivityItem(BaseModel):
    name: str
    impact: float
    weight: int
    max_option: str = ""
    min_option: str = ""


class TradeOffItem(BaseModel):
    name: str
    gains: list[dict[str, str | float]]
    losses: list[dict[str, str | float]]


class SimulationResponse(BaseModel):
    regret_scores: list[RegretScore]
    best_option_id: str | None
    sensitivity: list[SensitivityItem]
    trade_offs: list[TradeOffItem]
    distribution: dict[str, list[dict[str, float]]]
    runs: int
