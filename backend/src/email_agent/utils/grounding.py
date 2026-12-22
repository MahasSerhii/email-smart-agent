import re
from collections.abc import Sequence

from email_agent.constants.enums import Locale, ToolName
from email_agent.constants.holding_replies import (
    CALL_REQUEST_REPLIES,
    HOLDING_REPLIES,
    NAMED_GREETINGS,
    ORDER_NUMBER_EXAMPLE,
    ORDER_NUMBER_REPLIES,
    HoldingReply,
)
from email_agent.constants.instruction import EVIDENCE_SOURCES, InstructionSource
from email_agent.constants.limits import SUBJECT_MAX_LENGTH
from email_agent.models.agent import DraftContent, Observation
from email_agent.models.domain import RunRow
from email_agent.models.json_types import JsonObject
from email_agent.utils.eml_parser import parse_sender

REPLY_PREFIX = "Re: "


def output_is_grounded(tool: str, output: JsonObject) -> bool:
    if tool == ToolName.SEARCH_KNOWLEDGE_BASE:
        hits = output.get("hits")
        return isinstance(hits, list) and len(hits) > 0
    return True


def output_is_empty(tool: str, output: JsonObject) -> bool:
    if tool == ToolName.LOOKUP_ORDER:
        return output.get("found") is not True
    return not output_is_grounded(tool, output)


def evidence_instruction(run: RunRow) -> str | None:
    if run.instruction_source is InstructionSource.MATCHED:
        return run.reply_text or None
    return run.instruction if run.instruction_source in EVIDENCE_SOURCES else None


def has_evidence(observations: Sequence[Observation], instruction: str | None) -> bool:
    return bool((instruction or "").strip()) or any(item.grounded for item in observations)


def locale_of(language: str) -> Locale:
    try:
        return Locale(language.strip().lower())
    except ValueError:
        return Locale.EN


CYRILLIC = re.compile(r"[\u0400-\u04FF]")


def first_name_of(sender: str) -> str:
    name = parse_sender(sender)[0]
    token = name.split(" ")[0] if name else ""
    return "" if "@" in token else token


def holding_content(language: str, subject: str, sender: str = "") -> DraftContent:
    locale = locale_of(language)
    return _content(HOLDING_REPLIES[locale], subject, _greeting(locale, sender))


def call_request_content(
    language: str, subject: str, sender: str = "", order_line: str = ""
) -> DraftContent:
    locale = locale_of(language)
    reply = CALL_REQUEST_REPLIES[locale]
    line = f" {order_line}" if order_line else ""
    filled = HoldingReply(reply.greeting, reply.body.format(line), reply.sign_off)
    return _content(filled, subject, _greeting(locale, sender))


def order_number_content(language: str, subject: str, sender: str = "") -> DraftContent:
    locale = locale_of(language)
    reply = ORDER_NUMBER_REPLIES[locale]
    filled = HoldingReply(reply.greeting, reply.body.format(ORDER_NUMBER_EXAMPLE), reply.sign_off)
    return _content(filled, subject, _greeting(locale, sender))


def _greeting(locale: Locale, sender: str) -> str | None:
    name = first_name_of(sender)
    if locale is not Locale.UK and CYRILLIC.search(name):
        return None
    return NAMED_GREETINGS[locale].format(name) if name else None


def _content(reply: HoldingReply, subject: str, greeting: str | None = None) -> DraftContent:
    clean = subject.strip()
    title = clean if clean.lower().startswith(REPLY_PREFIX.lower()) else f"{REPLY_PREFIX}{clean}"
    return DraftContent(
        subject=title[:SUBJECT_MAX_LENGTH],
        body=f"{greeting or reply.greeting}\n\n{reply.body}\n\n{reply.sign_off}",
    )
