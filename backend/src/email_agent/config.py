from enum import StrEnum
from functools import lru_cache
from typing import Self

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class LlmProviderName(StrEnum):
    OPENAI = "openai"
    OLLAMA = "ollama"
    FAKE = "fake"
    REPLAY = "replay"


class AgentMode(StrEnum):
    INLINE = "inline"
    SEPARATE = "separate"


class Environment(StrEnum):
    DEVELOPMENT = "development"
    PRODUCTION = "production"
    TEST = "test"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", case_sensitive=True)

    NODE_ENV: Environment = Environment.DEVELOPMENT
    API_PORT: int = Field(gt=0)
    WEB_ORIGIN: str
    DATABASE_URL: str
    DATA_DIR: str
    EVAL_DIR: str
    DEMO_DIR: str = "demo"
    CRM_URL: str
    LLM_PROVIDER: LlmProviderName
    LLM_API_KEY: str = ""
    LLM_BASE_URL: str = ""
    LLM_CHAT_MODEL: str = Field(min_length=1)
    LLM_VISION_MODEL: str = ""
    EMBEDDING_MODEL: str = ""
    RETRIEVAL_MIN_VECTOR_SCORE: float = Field(default=0.45, ge=0, le=1)
    LLM_TRANSCRIPTION_MODEL: str = Field(min_length=1)
    LLM_PRICE_INPUT_PER_MTOK: float = Field(ge=0)
    LLM_PRICE_OUTPUT_PER_MTOK: float = Field(ge=0)
    LLM_PRICE_TRANSCRIBE_PER_MINUTE: float = Field(ge=0)
    AGENT_MODE: AgentMode = AgentMode.INLINE
    AGENT_MAX_STEPS: int = Field(default=4, gt=0)
    AGENT_STEP_TIMEOUT_MS: int = Field(default=60000, gt=0)
    MAX_EMAIL_CHARS: int = Field(default=20000, gt=0)
    MAX_EMAILS: int = Field(default=50, gt=0)
    EMAIL_TTL_DAYS: float = Field(default=7, gt=0)
    AUDIO_MAX_BYTES: int = Field(default=5_000_000, gt=0)
    MONTHLY_BUDGET_USD: float = Field(ge=0)
    LLM_KILL_SWITCH: bool = False
    PII_MASKING_ENABLED: bool = True
    MAIL_SENDING_ENABLED: bool = False
    MAIL_SEND_DELAY_SECONDS: int = Field(default=10, ge=0)
    MAIL_DAILY_LIMIT: int = Field(default=50, gt=0)
    SECRETS_KEY: str = ""
    GMAIL_IMAP_USER: str = ""
    GMAIL_IMAP_APP_PASSWORD: str = ""
    ALLOW_PRIVATE_MAIL_HOSTS: bool = False
    ALLOW_PRIVATE_API_HOSTS: bool = False

    @property
    def server_mailbox_ready(self) -> bool:
        return bool(self.GMAIL_IMAP_USER.strip() and self.GMAIL_IMAP_APP_PASSWORD.strip())

    @model_validator(mode="after")
    def ollama_needs_base_url(self) -> Self:
        if self.LLM_PROVIDER is LlmProviderName.OLLAMA and not self.LLM_BASE_URL:
            message = "LLM_BASE_URL is required when LLM_PROVIDER=ollama"
            raise ValueError(message)
        return self


@lru_cache
def load_settings() -> Settings:
    return Settings()
