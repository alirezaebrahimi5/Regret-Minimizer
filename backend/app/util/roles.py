from app.config import settings


def resolve_role_for_email(email: str) -> str:
    normalized = email.lower().strip()
    admin_set = {e.lower().strip() for e in settings.admin_emails}
    return "admin" if normalized in admin_set else "user"
