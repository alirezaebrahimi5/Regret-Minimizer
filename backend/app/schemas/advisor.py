from typing import Any, Literal

from pydantic import BaseModel, Field


class ChatMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class DecisionSummaryIn(BaseModel):
    id: str
    title: str
    category: str
    status: str
    regret_score: int | None = None
    progress: int = 0


class BusinessProfileIn(BaseModel):
    organization_name: str = ""
    industry: str = ""
    team_size: int | None = None
    strategic_themes: list[str] = Field(default_factory=list)


class AdvisorChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=8000)
    history: list[ChatMessageIn] = Field(default_factory=list, max_length=40)
    user_memory: list[str] = Field(default_factory=list, max_length=50)
    plan: Literal["free", "premium", "business"] = "premium"
    display_name: str = ""
    risk_tolerance: str | None = None
    business_profile: BusinessProfileIn | None = None
    decision_summaries: list[DecisionSummaryIn] = Field(default_factory=list, max_length=30)


class AdvisorActionOut(BaseModel):
    type: Literal[
        "create_decision",
        "add_memory",
        "create_initiative",
        "link_decision",
        "create_decision_with_initiative",
    ]
    label: str
    payload: dict[str, Any] = Field(default_factory=dict)


class AdvisorChatResponse(BaseModel):
    reply: str
    actions: list[AdvisorActionOut] = Field(default_factory=list)
    suggested_followups: list[str] = Field(default_factory=list)
    source: Literal["llm", "local", "mock"] = "local"
