import re
from datetime import date

from email_agent.utils.draft_check import check_draft

SENTENCE_END = re.compile(r"(?<=[.!?])\s+")
SUBSTANTIVE_WORDS = 5


def _substantive(sentence: str) -> bool:
    return len(sentence.split()) >= SUBSTANTIVE_WORDS and not sentence.rstrip().endswith(",")


def repair_draft(
    body: str, evidence: str, echo: str, today: date, strict_facts: bool = True
) -> str | None:
    kept_lines: list[str] = []
    removed = False
    substantive = 0
    for line in body.split("\n"):
        kept: list[str] = []
        for sentence in SENTENCE_END.split(line):
            if sentence and check_draft(sentence, evidence, echo, today, strict_facts):
                removed = True
                continue
            if sentence and _substantive(sentence):
                substantive += 1
            kept.append(sentence)
        if kept or not line.strip():
            kept_lines.append(" ".join(kept))
    if not removed or substantive == 0:
        return None
    repaired = re.sub(r"\n{3,}", "\n\n", "\n".join(kept_lines)).strip()
    return repaired if not check_draft(repaired, evidence, echo, today, strict_facts) else None
