from pydantic import BaseModel, Field


class AdminOverviewResponse(BaseModel):
    total_users: int
    total_admins: int
    total_decisions: int
    total_deleted_decisions: int
    total_events: int
    users_last_7_days: int
    events_last_7_days: int
    plan_breakdown: dict[str, int]
    event_breakdown: dict[str, int]


class AdminDailyMetric(BaseModel):
    date: str
    signups: int
    events: int


class AdminUserRow(BaseModel):
    id: str
    email: str
    display_name: str
    plan: str
    role: str
    created_at: str
    decision_count: int
    event_count: int


class AdminUsersResponse(BaseModel):
    users: list[AdminUserRow]
    total: int
    page: int
    limit: int


class AdminUpdateUserRequest(BaseModel):
    plan: str | None = Field(default=None, pattern="^(free|premium|business)$")
    role: str | None = Field(default=None, pattern="^(user|admin)$")
    display_name: str | None = Field(default=None, max_length=120)


class AdminEventRow(BaseModel):
    id: int
    user_id: str
    user_email: str
    event_name: str
    properties: dict
    created_at: str


class AdminEventsResponse(BaseModel):
    events: list[AdminEventRow]
    total: int


class AdminSystemResponse(BaseModel):
    dev_mode: bool
    app_name: str
    database_url: str
    admin_emails_configured: int
