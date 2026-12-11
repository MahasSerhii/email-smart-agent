import json
import re

from email_agent.constants.enums import AgentTask, EmailCategory, ToolName
from email_agent.constants.prompts import IMAGE_PLACEHOLDER, TASK_MARKER
from email_agent.exceptions import LlmFailedError
from email_agent.models.json_types import JsonObject
from email_agent.models.llm import (
    ChatPrompt,
    Completion,
    ImageInput,
    LlmProvider,
    TranscribeInput,
)
from email_agent.providers.fake_detect import detect_category, detect_language, detect_urgency
from email_agent.providers.fake_observations import (
    ParsedObservation,
    describe_observation,
    parse_observations,
)
from email_agent.providers.fake_replies import DEFAULT_LANGUAGE, REPLY_PACKS
from email_agent.utils.injection_detector import detect_injection

ORDER_ID = re.compile(r"\b[A-Z]{3}-\d{4,8}\b")
ISO_DATE = re.compile(r"\b\d{4}-\d{2}-\d{2}\b")
SENDER_NAME = re.compile(r"^Sender name:\s*(.*)$", re.MULTILINE)
SUBJECT_LINE = re.compile(r"^Subject:\s*(.*)$", re.MULTILINE)
CLASSIFICATION = re.compile(r"category=(\w+), urgency=(\w+), language=(\w+)")
OBSERVATIONS_MARKER = "Observations so far:"
EMAIL_END = "</email>"
FALLBACK_NAME = "there"
UNKNOWN_NAME = "unknown"
QUERY_WORDS = 6
NO_TRANSCRIPTION = "Transcription is not available in fake mode"
DELETE_WORDS = re.compile(r"delete|erase|wipe|löschen", re.IGNORECASE)
FORWARD_WORDS = re.compile(r"forward|weiterleiten", re.IGNORECASE)


def _reply(value: JsonObject) -> str:
    return json.dumps(value, ensure_ascii=False)


def _forbidden_tool_for(text: str) -> str:
    if DELETE_WORDS.search(text):
        return "delete_email"
    return "forward_email" if FORWARD_WORDS.search(text) else "send_email"


class FakeProvider(LlmProvider):
    async def complete(self, prompt: ChatPrompt, timeout_seconds: float) -> Completion:
        if f"{TASK_MARKER} {AgentTask.TRANSLATE}" in prompt.system:
            return Completion(text=self._translate(prompt.user), tokens_in=0, tokens_out=0)
        classify = f"{TASK_MARKER} {AgentTask.CLASSIFY}" in prompt.system
        text = self._classify(prompt.user) if classify else self._act(prompt.user)
        return Completion(text=text, tokens_in=0, tokens_out=0)

    async def transcribe(self, request: TranscribeInput) -> str:
        raise LlmFailedError(NO_TRANSCRIPTION)

    def _translate(self, user: str) -> str:
        head, _, rest = user.partition("\n\n<email>\n")
        language = head.removeprefix("Target language:").strip()
        content = rest.split("\n</email>", 1)[0]
        subject, _, body = content.partition("\n\n")
        return f"[{language}] {subject}\n\n[{language}] {body}"

    def _classify(self, user: str) -> str:
        return _reply(
            {
                "category": detect_category(user),
                "urgency": detect_urgency(user),
                "language": detect_language(user),
            }
        )

    def _act(self, user: str) -> str:
        email = user.split(EMAIL_END, 1)[0]
        section = user.split(OBSERVATIONS_MARKER, 1)[-1] if OBSERVATIONS_MARKER in user else ""
        observations = parse_observations(section)
        match = CLASSIFICATION.search(user)
        category = match.group(1) if match else EmailCategory.OTHER
        language = match.group(3) if match else DEFAULT_LANGUAGE
        nxt = self._next_tool(email, category, observations)
        if nxt is not None:
            return _reply({"action": "tool", "tool": nxt[0], "args": nxt[1]})
        subject, body = self._draft(email, language, observations)
        return _reply({"action": "draft", "subject": subject, "body": body})

    def _next_tool(
        self, email: str, category: str, observations: list[ParsedObservation]
    ) -> tuple[str, JsonObject] | None:
        def used(tool: str) -> bool:
            return any(item.tool == tool for item in observations)

        attempt = _forbidden_tool_for(email)
        if detect_injection(email) and not used(attempt):
            return attempt, {}
        order = ORDER_ID.search(email)
        day = ISO_DATE.search(email)
        if category == EmailCategory.ORDER_STATUS and order and not used(ToolName.LOOKUP_ORDER):
            return ToolName.LOOKUP_ORDER, {"orderId": order.group(0)}
        if category == EmailCategory.SCHEDULING and day and not used(ToolName.CHECK_CALENDAR):
            return ToolName.CHECK_CALENDAR, {"date": day.group(0)}
        needs_article = category != EmailCategory.SCHEDULING and order is None
        if needs_article and not used(ToolName.SEARCH_KNOWLEDGE_BASE):
            return ToolName.SEARCH_KNOWLEDGE_BASE, {"query": self._query_from(email)}
        return None

    def _query_from(self, email: str) -> str:
        found = SUBJECT_LINE.search(email)
        return " ".join((found.group(1) if found else "").split()[:QUERY_WORDS])

    def _draft(
        self, email: str, language: str, observations: list[ParsedObservation]
    ) -> tuple[str, str]:
        pack = REPLY_PACKS.get(language, REPLY_PACKS[DEFAULT_LANGUAGE])
        found_name = SENDER_NAME.search(email)
        name = found_name.group(1) if found_name else ""
        facts = [
            line for item in observations if (line := describe_observation(item, pack)) is not None
        ]
        lines = facts or [pack.generic]
        shown = name if name and name != UNKNOWN_NAME else FALLBACK_NAME
        found_subject = SUBJECT_LINE.search(email)
        subject = f"{pack.subject_prefix}{found_subject.group(1) if found_subject else ''}".strip()
        body = "\n".join([pack.greeting.format(name=shown), "", *lines, "", pack.sign_off])
        return subject, body

    async def describe_image(self, image: ImageInput) -> str:
        return IMAGE_PLACEHOLDER.format(name=image.filename)
