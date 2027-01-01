from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_PLACEHOLDER_SECRETS = frozenset({"", "replace-with-a-long-random-secret", "change-me"})
DEFAULT_SQLITE_DB_PATH = Path(__file__).resolve().parents[2] / "data" / "brain.db"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: Literal["development", "staging", "production", "test"] = "development"
    sqlite_db_path: str = str(DEFAULT_SQLITE_DB_PATH)
    gcp_project_id: str = ""
    firestore_database: str = "brain-database"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    jwt_secret: str = "local-dev-secret-change-in-production-0123456789abcdef"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    # Optional local bootstrap user (ignored when app_env == "production")
    bootstrap_admin_email: str = "admin@octyn.local"
    bootstrap_admin_password: str = "admin12345"
    bootstrap_admin_name: str = "Local Admin"

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @model_validator(mode="after")
    def validate_production_secret(self) -> "Settings":
        if self.app_env == "production":
            if self.jwt_secret in _PLACEHOLDER_SECRETS or len(self.jwt_secret) < 32:
                raise ValueError(
                    "JWT_SECRET must be set to a random secret of at least 32 characters "
                    "in production."
                )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
