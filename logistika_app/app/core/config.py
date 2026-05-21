from functools import lru_cache
from typing import Annotated, List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    APP_NAME: str = "Logistika API"
    APP_ENV: str = Field(default="development")
    DEBUG: bool = Field(default=True)

    DATABASE_URL: str = Field(
        default="postgresql+asyncpg://postgres:admin@localhost:5432/logistika",
    )

    SECRET_KEY: str = Field(default="change-me-in-production-please-use-long-random-string")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    SMTP_HOST: str = Field(default="smtp.gmail.com")
    SMTP_PORT: int = Field(default=587)
    SMTP_USER: str = Field(default="logistikapro7@gmail.com")
    SMTP_PASSWORD: str = Field(default="sfiptnfhvymdroge")
    
    SMTP_FROM_NAME: str = Field(default="Logistika")
    SMTP_TLS: bool = Field(default=True)

    EMAIL_CODE_EXPIRE_MINUTES: int = 10
    EMAIL_CODE_LENGTH: int = 6
    EMAIL_CODE_MAX_ATTEMPTS: int = 5

    OSRM_BASE_URL: str = Field(default="https://router.project-osrm.org")

    PRICE_BASE: float = 10000.0
    PRICE_PER_KM: float = 2500.0
    PRICE_PER_KG: float = 500.0
    PRICE_MIN: float = 15000.0

    FRONTEND_URL: str = Field(default="http://localhost:3000")
    CORS_ORIGINS: Annotated[List[str], NoDecode] = Field(
        default=["http://localhost:3000", "http://127.0.0.1:3000"]
    )

    VAPID_PUBLIC_KEY: str = Field(default="")
    VAPID_PRIVATE_KEY: str = Field(default="")
    VAPID_CONTACT_EMAIL: str = Field(default="mailto:admin@logistika.local")

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _split_cors(cls, v):
        """`CORS_ORIGINS` ni JSON list yoki vergul-ajratilgan string sifatida qabul qiladi."""
        if isinstance(v, str):
            s = v.strip()
            if s.startswith("["):
                import json
                return json.loads(s)
            return [item.strip() for item in s.split(",") if item.strip()]
        return v

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
