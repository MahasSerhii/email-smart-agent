from typing import Literal

from email_agent.api.schemas.base import ApiModel


class HealthStatus(ApiModel):
    status: Literal["ok", "degraded"]
    database: bool


class TranscribeResponse(ApiModel):
    text: str
