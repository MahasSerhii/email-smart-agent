from email_agent.api.schemas.base import ApiModel


class UsageTotals(ApiModel):
    calls: int
    tokens_in: float
    tokens_out: float
    cost_usd: float


class UsageByKind(UsageTotals):
    kind: str


class UsageByModel(UsageByKind):
    model: str


class UsageDay(UsageTotals):
    day: str


class UsageSummary(ApiModel):
    today: UsageTotals
    month: UsageTotals
    month_by_kind: list[UsageByKind]
    month_by_model: list[UsageByModel]
    daily: list[UsageDay]
    monthly_budget_usd: float
