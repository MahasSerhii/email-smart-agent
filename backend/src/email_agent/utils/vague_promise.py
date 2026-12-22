import re

VAGUE_CONTACT = re.compile(
    r"\b(?:will|shall)\s+be\s+in\s+touch(?:\s+with\s+you)?(?:\s+(?:very\s+)?(?:shortly|soon))?"
    r"|\b(?:will|shall)\s+contact\s+you(?:\s+(?:very\s+)?(?:shortly|soon))?",
    re.IGNORECASE,
)
REPLACEMENT = "will reply by email"


def soften_promises(body: str) -> str:
    return VAGUE_CONTACT.sub(REPLACEMENT, body)
