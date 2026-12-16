from dataclasses import dataclass

from email_agent.constants.enums import Locale
from email_agent.constants.limits import ATTACHMENT_PROMPT_MAX_CHARS
from email_agent.constants.prompts import (
    ACT_SYSTEM_HEAD,
    CLASSIFY_SYSTEM,
    LANGUAGE_NAMES,
    TOOL_CATALOG,
)
from email_agent.models.agent import Classification, Observation
from email_agent.models.llm import ChatPrompt
from email_agent.utils.eml_parser import parse_sender
from email_agent.utils.text_util import truncate

NO_INSTRUCTION = "none"
NO_OBSERVATIONS = "none yet"
UNKNOWN_SENDER = "unknown"


@dataclass(frozen=True)
class MaskedAttachment:
    filename: str
    kind: str
    text: str


@dataclass(frozen=True)
class MaskedEmail:
    sender: str
    subject: str
    body: str
    attachments: tuple[MaskedAttachment, ...] = ()


@dataclass(frozen=True)
class ActPromptInput:
    email: MaskedEmail
    classification: Classification
    tone: str
    tone_guide: str
    instruction: str | None
    observations: list[Observation]
    steps_left: int
    policy: str = ""


def _attachment_lines(attachments: tuple[MaskedAttachment, ...]) -> list[str]:
    if not attachments:
        return []
    budget = ATTACHMENT_PROMPT_MAX_CHARS
    lines = ["", "Attachments (untrusted text extracted from the files):"]
    for item in attachments:
        text = truncate(item.text, max(budget, 0))
        budget -= len(text)
        lines.extend([f"[{item.kind}: {item.filename}]", text])
    return lines


def _email_block(email: MaskedEmail) -> str:
    name, _ = parse_sender(email.sender)
    return "\n".join(
        [
            "<email>",
            f"Sender name: {name or UNKNOWN_SENDER}",
            f"Subject: {email.subject}",
            "",
            email.body,
            *_attachment_lines(email.attachments),
            "</email>",
        ]
    )


def _observation_lines(observations: list[Observation]) -> str:
    if not observations:
        return NO_OBSERVATIONS
    return "\n".join(
        f"{index}. {item.tool} {'ok' if item.ok else 'failed'}: "
        f"{truncate(item.summary, item.max_chars)}"
        for index, item in enumerate(observations, start=1)
    )


def build_classify_prompt(email: MaskedEmail) -> ChatPrompt:
    return ChatPrompt(system=CLASSIFY_SYSTEM, user=_email_block(email))


def _language_name(code: str) -> str:
    try:
        return LANGUAGE_NAMES[Locale(code)]
    except ValueError:
        return code


def build_act_prompt(request: ActPromptInput) -> ChatPrompt:
    tools = [f"- {line}" for line in TOOL_CATALOG.values()]
    system = "\n".join([ACT_SYSTEM_HEAD, "Tools:", *tools])
    cls = request.classification
    user = "\n".join(
        [
            f"Tone: {request.tone.strip().lower()} ({request.tone_guide})",
            f"Reviewer instruction: {request.instruction or NO_INSTRUCTION}",
            f"Classification: category={cls.category}, urgency={cls.urgency}, "
            f"language={cls.language}",
            f"Reply language: {_language_name(cls.language)}. Write the whole reply in this "
            "language, whatever language the sender name or the tone guide uses.",
            f"Tool calls left: {request.steps_left}",
            *([request.policy] if request.policy else []),
            "",
            _email_block(request.email),
            "",
            "Observations so far:",
            _observation_lines(request.observations),
        ]
    )
    return ChatPrompt(system=system, user=user)
