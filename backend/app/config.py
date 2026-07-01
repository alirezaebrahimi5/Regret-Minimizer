from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Regret Minimizer API"
    debug: bool = False
    dev_mode: bool = False
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    default_simulation_runs: int = 2000
    max_simulation_runs: int = 5000
    openai_api_key: str | None = None
    openai_base_url: str = "https://api.openai.com/v1"
    llm_model: str = "gpt-4o-mini"
    advisor_max_history: int = 20
    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None
    stripe_price_premium: str | None = None
    stripe_price_business: str | None = None
    app_url: str = "http://localhost:3000"
    database_url: str = "sqlite+aiosqlite:///./data/regret.db"
    jwt_secret_key: str = "dev-change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7
    admin_emails: list[str] = []
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = None
    smtp_from: str = "Regret Minimizer <noreply@regretminimizer.app>"
    smtp_use_tls: bool = True
    reminders_enabled: bool = True


settings = Settings()
