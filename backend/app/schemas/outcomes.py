from pydantic import BaseModel


class OutcomeSummaryResponse(BaseModel):
    decisions_with_outcomes: int
    total_committed: int
    average_prediction_error: float | None
    accuracy_score: int | None
    items: list[dict]
