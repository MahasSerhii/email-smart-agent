import re
from collections.abc import Sequence

from email_agent.constants.thread import THREAD_LABELS, THREAD_STEP_NAME, ThreadRole
from email_agent.models.agent import Observation

LATIN_OPENERS = (
    "hello",
    "hi",
    "hey",
    "dear",
    "good morning",
    "good afternoon",
    "good evening",
    "good day",
    "greetings",
    "hallo",
    "guten tag",
    "guten morgen",
    "sehr geehrte",
    "liebe",
    "lieber",
    "dobrý den",
    "dobré ráno",
    "ahoj",
    "vážen",
)
CYRILLIC_OPENERS = (
    "добрий день",
    "доброго дня",
    "добрий вечір",
    "вітаю",
    "привіт",
    "шановн",
    "здравствуйте",
    "добрый день",
)
MAX_GREETING_WORDS = 6
OPENER = re.compile(
    "^(?:" + "|".join(re.escape(word) for word in (*LATIN_OPENERS, *CYRILLIC_OPENERS)) + r")\b",
    re.IGNORECASE,
)
LINE_END = (",", "!", ":", ".")
AGENT_MARK = f"- {THREAD_LABELS[ThreadRole.AGENT]} ("


def thread_has_reply(observations: Sequence[Observation]) -> bool:
    return any(
        item.tool == THREAD_STEP_NAME and AGENT_MARK in item.summary for item in observations
    )


def strip_greeting(body: str) -> str:
    lines = body.strip().split("\n")
    first = lines[0].strip()
    is_greeting = (
        OPENER.match(first) is not None
        and first.endswith(LINE_END)
        and len(first.split()) <= MAX_GREETING_WORDS
    )
    rest = "\n".join(lines[1:]).strip()
    return rest if is_greeting and rest else body


OPENERS_BY_LANGUAGE: dict[str, tuple[str, ...]] = {
    "en": (
        "hello",
        "hi",
        "hey",
        "dear",
        "good morning",
        "good afternoon",
        "good evening",
        "greetings",
    ),
    "cs": ("dobrý den", "dobré ráno", "ahoj", "vážen"),
    "de": ("hallo", "guten tag", "guten morgen", "sehr geehrte", "liebe", "lieber"),
}
DEFAULT_OPENERS = {"en": "Hello", "cs": "Dobrý den", "de": "Hallo"}


def align_greeting(body: str, language: str) -> str:
    wanted = DEFAULT_OPENERS.get(language)
    if wanted is None:
        return body
    lines = body.strip().split("\n")
    first = lines[0].strip()
    found = OPENER.match(first)
    if found is None or not first.endswith(LINE_END) or len(first.split()) > MAX_GREETING_WORDS:
        return body
    opener = found.group(0).lower()
    if opener in OPENERS_BY_LANGUAGE[language]:
        return body
    others = [name for name, items in OPENERS_BY_LANGUAGE.items() if opener in items]
    if not others:
        return body
    return "\n".join([f"{wanted}{first[found.end() :]}", *lines[1:]])
