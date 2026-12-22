from email_agent.config import Settings
from email_agent.constants.enums import AuditAction, AuditActor, StepStatus, StepType
from email_agent.constants.limits import (
    ATTACHMENT_TEXT_MAX_CHARS,
    REPLY_TEXT_STEP,
    RETRIEVAL_QUERY_CHARS,
    SOURCE_PROMPT_MAX_CHARS,
    SOURCE_STEP_PREFIX,
    SOURCES_PER_REPLY,
)
from email_agent.models.agent import Observation
from email_agent.models.domain import EmailRow, RunRow
from email_agent.models.json_types import JsonObject
from email_agent.models.sources import SourceHit
from email_agent.repositories.sources import SourcesRepository
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.source_retriever import Retrieval, SourceRetriever
from email_agent.utils.eml_parser import parse_sender
from email_agent.utils.injection_detector import detect_injection
from email_agent.utils.keyword_query import keywords_of
from email_agent.utils.pii_masker import mask_pii
from email_agent.utils.source_excerpt import relevant_excerpt
from email_agent.utils.table_rows import (
    is_personal,
    order_references,
    own_rows,
    parse_table,
    render_rows,
)


class SourcesStep:
    def __init__(
        self,
        sources: SourcesRepository,
        retriever: SourceRetriever,
        recorder: AgentRecorder,
        settings: Settings,
    ) -> None:
        self._sources = sources
        self._retriever = retriever
        self._recorder = recorder
        self._settings = settings

    async def fetch(self, run: RunRow, email: EmailRow) -> list[Observation]:
        await self._record_reply_text(run)
        text = f"{email.subject} {email.body}"
        keywords = keywords_of(text)
        if run.source_ids:
            chosen = await self._sources.find_by_ids(
                email.owner_id, run.source_ids, ATTACHMENT_TEXT_MAX_CHARS
            )
            return await self._tables_and_excerpts(run, email, chosen, keywords)
        tables = [
            hit
            for hit in await self._sources.search(
                email.owner_id, keywords, SOURCES_PER_REPLY, ATTACHMENT_TEXT_MAX_CHARS
            )
            if _is_personal_table(hit)
        ]
        observations = await self._tables_and_excerpts(run, email, tables, keywords)
        query = mask_pii(text).text if self._settings.PII_MASKING_ENABLED else text
        found = await self._retriever.retrieve(email.owner_id, query[:RETRIEVAL_QUERY_CHARS])
        return observations + await self._passages(run, found)

    async def _record_reply_text(self, run: RunRow) -> None:
        if run.reply_text:
            await self._recorder.step(
                run.id,
                StepType.TOOL,
                REPLY_TEXT_STEP,
                StepStatus.OK,
                {},
                {"kind": "reply_text", "chars": len(run.reply_text)},
            )

    async def _tables_and_excerpts(
        self, run: RunRow, email: EmailRow, hits: list[SourceHit], keywords: list[str]
    ) -> list[Observation]:
        scoped = [(hit, _own_text(hit, email)) for hit in hits]
        return [
            await self._record(
                run, hit, relevant_excerpt(self._masked(text), keywords, SOURCE_PROMPT_MAX_CHARS)
            )
            for hit, text in scoped
            if text
        ]

    async def _passages(self, run: RunRow, found: Retrieval) -> list[Observation]:
        details: JsonObject = {
            "mode": found.mode,
            "passages": found.passages,
            "bestWordCoverage": round(found.best_coverage, 2),
            "bestMeaningScore": round(found.best_vector, 2),
        }
        return [
            await self._record(run, hit, self._masked(hit.text)[:SOURCE_PROMPT_MAX_CHARS], details)
            for hit in found.hits
        ]

    def _masked(self, text: str) -> str:
        return mask_pii(text).text if self._settings.PII_MASKING_ENABLED else text

    async def _record(
        self, run: RunRow, hit: SourceHit, text: str, details: JsonObject | None = None
    ) -> Observation:
        name = f"{SOURCE_STEP_PREFIX}{hit.name}"
        await self._recorder.step(
            run.id,
            StepType.TOOL,
            name,
            StepStatus.OK,
            {"sourceId": str(hit.id)},
            {"kind": hit.kind, "chars": len(text), **(details or {})},
        )
        await self._recorder.log(
            run.id, AuditActor.SYSTEM, AuditAction.SOURCE_USED, {"sourceId": str(hit.id)}
        )
        if detect_injection(text):
            await self._recorder.log(run.id, AuditActor.SYSTEM, AuditAction.INJECTION_SUSPECTED)
        return Observation(name, True, text, SOURCE_PROMPT_MAX_CHARS, grounded=True)


def _is_personal_table(hit: SourceHit) -> bool:
    table = parse_table(hit.text)
    return table is not None and is_personal(table)


def _own_text(hit: SourceHit, email: EmailRow) -> str:
    table = parse_table(hit.text)
    if table is None or not is_personal(table):
        return hit.text
    _, address = parse_sender(email.sender)
    references = order_references(f"{email.subject}\n{email.body}")
    rows = own_rows(table, address, references, need_reference=False)
    return render_rows(table, rows) if rows else ""
