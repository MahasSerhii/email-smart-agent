from pydantic import BaseModel, ConfigDict

from email_agent.constants.enums import UsageKind


class LlmCallRecord(BaseModel):
    model_config = ConfigDict(frozen=True)

    kind: UsageKind
    model: str
    tokens_in: int
    tokens_out: int
    cost_usd: float
    latency_ms: int


class UsageRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    period: str
    kind: str
    calls: int
    tokens_in: float
    tokens_out: float
    cost_usd: float


class UsageByModelRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    model: str
    kind: str
    calls: int
    tokens_in: float
    tokens_out: float
    cost_usd: float


class UsageDayRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    day: str
    calls: int
    tokens_in: float
    tokens_out: float
    cost_usd: float


class DailyCostRow(BaseModel):
    model_config = ConfigDict(frozen=True)

    day: str
    calls: int
    cost_usd: float


class TotalRow(BaseModel):
    total: float
