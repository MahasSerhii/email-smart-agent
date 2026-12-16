import asyncio
import contextlib
import logging

from email_agent.config import Settings
from email_agent.constants.limits import (
    MAINTENANCE_INTERVAL_SECONDS,
    POLL_INTERVAL_SECONDS,
    STALE_RUN_MINUTES,
)
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.runs import RunsRepository
from email_agent.services.agent_runner import AgentRunner
from email_agent.services.screening_step import ScreeningStep

logger = logging.getLogger(__name__)

STALE_REASON = "The run was interrupted and marked as failed"


class AgentWorker:
    def __init__(
        self,
        runs: RunsRepository,
        emails: EmailsRepository,
        runner: AgentRunner,
        screening: ScreeningStep,
        settings: Settings,
    ) -> None:
        self._runs = runs
        self._emails = emails
        self._runner = runner
        self._screening = screening
        self._settings = settings
        self._tasks: list[asyncio.Task[None]] = []

    def start(self) -> None:
        self._tasks = [
            asyncio.create_task(self._poll_forever()),
            asyncio.create_task(self._maintain_forever()),
        ]
        logger.info("agent_worker_started mode=%s", self._settings.AGENT_MODE)

    async def stop(self) -> None:
        for task in self._tasks:
            task.cancel()
        for task in self._tasks:
            with contextlib.suppress(asyncio.CancelledError):
                await task
        self._tasks = []

    async def tick(self) -> bool:
        run = await self._runs.claim()
        if run is None:
            return False
        if not await self._screening.ignored(run):
            await self._runner.execute(run)
        return True

    async def drain(self) -> int:
        processed = 0
        while await self.tick():
            processed += 1
        return processed

    async def maintain(self) -> None:
        failed = await self._runs.fail_stale(STALE_RUN_MINUTES, STALE_REASON)
        removed = await self._emails.delete_older_than_days(self._settings.EMAIL_TTL_DAYS)
        if failed or removed:
            logger.info("maintenance_done stale_runs_failed=%s emails_removed=%s", failed, removed)

    async def _poll_forever(self) -> None:
        while True:
            try:
                await self.drain()
            except Exception:
                logger.exception("Worker tick failed")
            await asyncio.sleep(POLL_INTERVAL_SECONDS)

    async def _maintain_forever(self) -> None:
        while True:
            try:
                await self.maintain()
            except Exception:
                logger.exception("Maintenance failed")
            await asyncio.sleep(MAINTENANCE_INTERVAL_SECONDS)
