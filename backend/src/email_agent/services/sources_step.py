from email_agent.config import Settings
from email_agent.constants.enums import AuditAction, AuditActor, StepStatus, StepType
from email_agent.constants.limits import (
    SOURCE_PROMPT_MAX_CHARS,
    SOURCE_STEP_PREFIX,
    SOURCES_PER_REPLY,
)
from email_agent.models.agent import Observation
from email_agent.models.domain import EmailRow, RunRow
from email_agent.models.sources import SourceHit
from email_agent.repositories.sources import SourcesRepository
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.utils.injection_detector import detect_injection
from email_agent.utils.keyword_query import keywords_of
from email_agent.utils.pii_masker import mask_pii


class SourcesStep:
    def __init__(
        self, sources: SourcesRepository, recorder: AgentRecorder, settings: Settings
    ) -> None:
        self._sources = sources
        self._recorder = recorder
        self._settings = settings

    async def fetch(self, run: RunRow, email: EmailRow) -> list[Observation]:
        if run.source_ids:
            hits = await self._sources.find_by_ids(
                email.owner_id, run.source_ids, SOURCE_PROMPT_MAX_CHARS
            )
            return [await self._record(run, hit) for hit in hits]
        keywords = keywords_of(f"{email.subject} {email.body}")
        hits = await self._sources.search(
            email.owner_id, keywords, SOURCES_PER_REPLY, SOURCE_PROMPT_MAX_CHARS
        )
        return [await self._record(run, hit) for hit in hits]

    async def _record(self, run: RunRow, hit: SourceHit) -> Observation:
        name = f"{SOURCE_STEP_PREFIX}{hit.name}"
        text = mask_pii(hit.text).text if self._settings.PII_MASKING_ENABLED else hit.text
        await self._recorder.step(
            run.id,
            StepType.TOOL,
            name,
            StepStatus.OK,
            {"sourceId": str(hit.id)},
            {"kind": hit.kind, "chars": len(hit.text)},
        )
        await self._recorder.log(
            run.id, AuditActor.SYSTEM, AuditAction.SOURCE_USED, {"sourceId": str(hit.id)}
        )
        if detect_injection(text):
            await self._recorder.log(run.id, AuditActor.SYSTEM, AuditAction.INJECTION_SUSPECTED)
        return Observation(name, True, text, SOURCE_PROMPT_MAX_CHARS, grounded=True)
