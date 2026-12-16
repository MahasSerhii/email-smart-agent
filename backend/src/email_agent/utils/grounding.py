from collections.abc import Sequence

from email_agent.constants.enums import Locale, ToolName
from email_agent.constants.holding_replies import HOLDING_REPLIES
from email_agent.constants.instruction import EVIDENCE_SOURCES
from email_agent.constants.limits import SUBJECT_MAX_LENGTH
from email_agent.models.agent import DraftContent, Observation
from email_agent.models.domain import RunRow
from email_agent.models.json_types import JsonObject

REPLY_PREFIX = "Re: "


def output_is_grounded(tool: str, output: JsonObject) -> bool:
    if tool != ToolName.SEARCH_KNOWLEDGE_BASE:
        return True
    hits = output.get("hits")
    return isinstance(hits, list) and len(hits) > 0


def evidence_instruction(run: RunRow) -> str | None:
    return run.instruction if run.instruction_source in EVIDENCE_SOURCES else None


def has_evidence(observations: Sequence[Observation], instruction: str | None) -> bool:
    return bool((instruction or "").strip()) or any(item.grounded for item in observations)


def _locale_of(language: str) -> Locale:
    try:
        return Locale(language.strip().lower())
    except ValueError:
        return Locale.EN


def holding_content(language: str, subject: str) -> DraftContent:
    reply = HOLDING_REPLIES[_locale_of(language)]
    clean = subject.strip()
    title = clean if clean.lower().startswith(REPLY_PREFIX.lower()) else f"{REPLY_PREFIX}{clean}"
    return DraftContent(
        subject=title[:SUBJECT_MAX_LENGTH],
        body=f"{reply.greeting}\n\n{reply.body}\n\n{reply.sign_off}",
    )
