from uuid import UUID

from psycopg.types.json import Jsonb

from email_agent.constants.enums import RunStatus
from email_agent.constants.instruction import InstructionSource
from email_agent.database import Database
from email_agent.models.domain import NewStep, RunRow, StepRow
from email_agent.models.usage import TotalRow

RUN_COLUMNS = """id, email_id, status, tone, tone_guide, instruction, instruction_source, reply_text, reference_urls, source_ids, total_tokens, cost_usd, error,
    started_at, finished_at, created_at"""


class RunsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def create(
        self,
        email_id: UUID,
        tone: str,
        tone_guide: str,
        instruction: str | None,
        instruction_source: InstructionSource,
        reference_urls: list[str],
        source_ids: list[UUID],
        reply_text: str = "",
    ) -> RunRow:
        row = await self._db.fetch_one(
            RunRow,
            f"""INSERT INTO agent_runs (email_id, status, tone, tone_guide, instruction, instruction_source,
                                        reference_urls, source_ids, reply_text)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING {RUN_COLUMNS}""",
            (
                email_id,
                RunStatus.QUEUED,
                tone,
                tone_guide,
                instruction,
                instruction_source,
                reference_urls,
                source_ids,
                reply_text,
            ),
        )
        if row is None:
            message = "Run insert returned no row"
            raise RuntimeError(message)
        return row

    async def claim(self) -> RunRow | None:
        return await self._db.fetch_one(
            RunRow,
            f"""UPDATE agent_runs SET status = %s, started_at = now()
                WHERE id = (SELECT id FROM agent_runs WHERE status = %s
                            ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED)
                RETURNING {RUN_COLUMNS}""",
            (RunStatus.RUNNING, RunStatus.QUEUED),
        )

    async def find_latest_for_email(self, email_id: UUID) -> RunRow | None:
        return await self._db.fetch_one(
            RunRow,
            f"""SELECT {RUN_COLUMNS} FROM agent_runs WHERE email_id = %s
                ORDER BY created_at DESC LIMIT 1""",
            (email_id,),
        )

    async def has_active_run(self, email_id: UUID) -> bool:
        row = await self._db.fetch_one(
            TotalRow,
            """SELECT COUNT(*)::float AS total FROM agent_runs
               WHERE email_id = %s AND status IN (%s, %s)""",
            (email_id, RunStatus.QUEUED, RunStatus.RUNNING),
        )
        return bool(row and row.total > 0)

    async def finish(
        self, run_id: UUID, status: RunStatus, tokens: int, cost_usd: float, error: str | None
    ) -> None:
        await self._db.execute(
            """UPDATE agent_runs SET status = %s, total_tokens = %s, cost_usd = %s, error = %s,
                                     finished_at = now() WHERE id = %s""",
            (status, tokens, cost_usd, error, run_id),
        )

    async def fail_stale(self, minutes: int, reason: str) -> int:
        return await self._db.execute(
            """UPDATE agent_runs SET status = %s, error = %s, finished_at = now()
               WHERE status = %s AND started_at < now() - (%s * interval '1 minute')""",
            (RunStatus.FAILED, reason, RunStatus.RUNNING, minutes),
        )

    async def add_step(self, step: NewStep) -> None:
        await self._db.execute(
            """INSERT INTO run_steps (run_id, seq, type, name, status, input, output, tokens,
                                      duration_ms)
               VALUES (%s, (SELECT COALESCE(MAX(seq), 0) + 1 FROM run_steps WHERE run_id = %s),
                       %s, %s, %s, %s, %s, %s, %s)""",
            (
                step.run_id,
                step.run_id,
                step.type,
                step.name,
                step.status,
                Jsonb(step.input),
                Jsonb(step.output),
                step.tokens,
                step.duration_ms,
            ),
        )

    async def list_steps(self, run_id: UUID) -> list[StepRow]:
        return await self._db.fetch(
            StepRow,
            """SELECT seq, type, name, status, input, output, tokens, duration_ms
               FROM run_steps WHERE run_id = %s ORDER BY seq""",
            (run_id,),
        )
