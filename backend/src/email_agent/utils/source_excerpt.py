from email_agent.constants.limits import EXCERPT_CHUNK_CHARS

GAP = "\n…\n"


def _chunks(text: str) -> list[str]:
    chunks: list[str] = []
    current = ""
    for line in text.split("\n"):
        if current and len(current) + len(line) > EXCERPT_CHUNK_CHARS:
            chunks.append(current)
            current = ""
        current = f"{current}\n{line}" if current else line
    if current:
        chunks.append(current)
    return chunks


def _score(chunk: str, keywords: list[str]) -> int:
    lowered = chunk.lower()
    return sum(1 for word in keywords if word.lower() in lowered)


def relevant_excerpt(text: str, keywords: list[str], limit: int) -> str:
    if len(text) <= limit:
        return text
    chunks = _chunks(text)
    ranked = sorted(range(len(chunks)), key=lambda index: (-_score(chunks[index], keywords), index))
    chosen: list[int] = []
    used = 0
    for index in [0, *ranked]:
        cost = len(chunks[index]) + len(GAP)
        if index not in chosen and used + cost <= limit:
            chosen.append(index)
            used += cost
    return GAP.join(chunks[index] for index in sorted(chosen))[:limit]
