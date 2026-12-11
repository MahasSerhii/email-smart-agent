from dataclasses import dataclass

from email_agent.config import Settings
from email_agent.models.usage import UsageByModelRow, UsageDayRow, UsageRow
from email_agent.repositories.usage import UsageRepository

CHART_DAYS = 14
PERIOD_TODAY = "today"
PERIOD_MONTH = "month"


@dataclass(frozen=True)
class Totals:
    calls: int = 0
    tokens_in: float = 0
    tokens_out: float = 0
    cost_usd: float = 0

    def plus(self, calls: int, tokens_in: float, tokens_out: float, cost_usd: float) -> "Totals":
        return Totals(
            self.calls + calls,
            self.tokens_in + tokens_in,
            self.tokens_out + tokens_out,
            self.cost_usd + cost_usd,
        )


@dataclass(frozen=True)
class UsageSummaryData:
    today: Totals
    month: Totals
    month_by_kind: list[UsageRow]
    month_by_model: list[UsageByModelRow]
    daily: list[UsageDayRow]
    monthly_budget_usd: float


def _totals(rows: list[UsageRow], period: str) -> Totals:
    total = Totals()
    for row in rows:
        if row.period == period:
            total = total.plus(row.calls, row.tokens_in, row.tokens_out, row.cost_usd)
    return total


def summarize_usage(
    periods: list[UsageRow],
    by_model: list[UsageByModelRow],
    daily: list[UsageDayRow],
    budget: float,
) -> UsageSummaryData:
    by_kind = sorted(
        (row for row in periods if row.period == PERIOD_MONTH),
        key=lambda row: row.tokens_in + row.tokens_out,
        reverse=True,
    )
    return UsageSummaryData(
        today=_totals(periods, PERIOD_TODAY),
        month=_totals(periods, PERIOD_MONTH),
        month_by_kind=by_kind,
        month_by_model=sorted(
            by_model, key=lambda row: row.tokens_in + row.tokens_out, reverse=True
        ),
        daily=daily,
        monthly_budget_usd=budget,
    )


class UsageService:
    def __init__(self, repository: UsageRepository, settings: Settings) -> None:
        self._repository = repository
        self._settings = settings

    async def summary(self) -> UsageSummaryData:
        periods = await self._repository.period_totals()
        by_model = await self._repository.month_by_model()
        daily = await self._repository.last_days(CHART_DAYS)
        return summarize_usage(periods, by_model, daily, self._settings.MONTHLY_BUDGET_USD)
