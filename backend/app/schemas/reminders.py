from pydantic import BaseModel


class ReminderProcessResponse(BaseModel):
    sent: int
    skipped: int
    due_count: int


class UserPreferencesRequest(BaseModel):
    email_reminders_enabled: bool
