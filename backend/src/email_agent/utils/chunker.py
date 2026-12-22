import re

from email_agent.constants.limits import CHUNK_OVERLAP, CHUNK_SIZE
from email_agent.utils.table_rows import is_personal, parse_table

SENTENCE_END = re.compile(r"(?<=[.!?])\s+")
HEADING = re.compile(r"^#{1,6} ")
BLOCK_JOIN = "\n\n"


def _blocks(text: str) -> list[str]:
    blocks: list[str] = []
    for block in re.split(r"\n\s*\n", text.replace("\r\n", "\n")):
        current: list[str] = []
        for line in block.split("\n"):
            if HEADING.match(line) and current:
                blocks.append("\n".join(current))
                current = []
            current.append(line)
        blocks.append("\n".join(current))
    return [block.strip() for block in blocks if block.strip()]


def _pieces(block: str, size: int) -> list[str]:
    if len(block) <= size:
        return [block]
    pieces: list[str] = []
    for sentence in SENTENCE_END.split(block):
        if len(sentence) <= size:
            pieces.append(sentence)
        else:
            pieces.extend(sentence[start : start + size] for start in range(0, len(sentence), size))
    return pieces


def _overlap_tail(chunk: str, overlap: int) -> str:
    if overlap <= 0 or len(chunk) <= overlap:
        return ""
    tail = chunk[-overlap:]
    space = re.search(r"\s", tail)
    return tail[space.end() :].strip() if space else ""


def chunk_text(text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    chunks: list[str] = []
    current = ""
    for piece in (piece for block in _blocks(text) for piece in _pieces(block, size)):
        if current and len(current) + len(piece) + len(BLOCK_JOIN) > size:
            chunks.append(current.strip())
            current = _overlap_tail(current, overlap)
        current = f"{current}{BLOCK_JOIN}{piece}" if current else piece
    if current.strip():
        chunks.append(current.strip())
    return chunks


def _table_chunks(header: str, rows: list[str], size: int) -> list[str]:
    chunks: list[str] = []
    current = header
    for row in rows:
        if len(current) + len(row) + 1 > size and current != header:
            chunks.append(current)
            current = header
        current = f"{current}\n{row}"
    if current != header:
        chunks.append(current)
    return chunks


def chunk_source(text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    table = parse_table(text)
    if table is None:
        return chunk_text(text, size, overlap)
    if is_personal(table):
        return []
    lines = [line for line in text.replace("\r\n", "\n").split("\n") if line.strip()]
    header = lines[0]
    return _table_chunks(header, lines[1:], size)
