from email_agent.database import Database
from email_agent.models.usage import (
    DailyCostRow,
    LlmCallRecord,
    TotalRow,
    UsageByModelRow,
    UsageDayRow,
    UsageRow,
)

MONTH_START = "date_trunc('month', now())"
SUMS = """COALESCE(SUM({p}tokens_in), 0)::float AS tokens_in,
          COALESCE(SUM({p}tokens_out), 0)::float AS tokens_out,
          COALESCE(SUM({p}cost_usd), 0)::float AS cost_usd"""


class UsageRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def record(self, call: LlmCallRecord) -> None:
        await self._db.execute(
            """INSERT INTO llm_usage (kind, model, tokens_in, tokens_out, cost_usd, latency_ms)
               VALUES (%s, %s, %s, %s, %s, %s)""",
            (
                call.kind,
                call.model,
                call.tokens_in,
                call.tokens_out,
                call.cost_usd,
                call.latency_ms,
            ),
        )

    async def month_to_date_cost_usd(self) -> float:
        row = await self._db.fetch_one(
            TotalRow,
            f"""SELECT COALESCE(SUM(cost_usd), 0)::float AS total FROM llm_usage
                WHERE created_at >= {MONTH_START}""",
        )
        return row.total if row else 0.0

    async def period_totals(self) -> list[UsageRow]:
        return await self._db.fetch(
            UsageRow,
            f"""SELECT p.period, u.kind, COUNT(*)::int AS calls, {SUMS.format(p="u.")}
                FROM llm_usage u
                JOIN (VALUES ('today', date_trunc('day', now())),
                             ('month', {MONTH_START})) AS p(period, since)
                  ON u.created_at >= p.since
                GROUP BY p.period, u.kind""",
        )

    async def month_by_model(self) -> list[UsageByModelRow]:
        return await self._db.fetch(
            UsageByModelRow,
            f"""SELECT model, kind, COUNT(*)::int AS calls, {SUMS.format(p="")}
                FROM llm_usage WHERE created_at >= {MONTH_START} GROUP BY model, kind""",
        )

    async def last_days(self, days: int) -> list[UsageDayRow]:
        return await self._db.fetch(
            UsageDayRow,
            f"""SELECT to_char(d.day, 'YYYY-MM-DD') AS day, COUNT(u.id)::int AS calls,
                       {SUMS.format(p="u.")}
                FROM generate_series(date_trunc('day', now()) - ((%s - 1) * interval '1 day'),
                                     date_trunc('day', now()), interval '1 day') AS d(day)
                LEFT JOIN llm_usage u
                  ON u.created_at >= d.day AND u.created_at < d.day + interval '1 day'
                GROUP BY d.day ORDER BY d.day""",
            (days,),
        )

    async def daily_costs(self, days: int) -> list[DailyCostRow]:
        return await self._db.fetch(
            DailyCostRow,
            """SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
                      COUNT(*)::int AS calls, SUM(cost_usd)::float AS cost_usd
               FROM llm_usage WHERE created_at >= now() - (%s * interval '1 day')
               GROUP BY 1 ORDER BY 1 DESC""",
            (days,),
        )
