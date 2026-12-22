from enum import StrEnum


class InstructionSource(StrEnum):
    NONE = "none"
    DEFAULT = "default"
    MATCHED = "matched"
    REVIEWER = "reviewer"


EVIDENCE_SOURCES = frozenset({InstructionSource.REVIEWER})
