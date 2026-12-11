import re
from dataclasses import dataclass
from enum import StrEnum


class PiiKind(StrEnum):
    EMAIL = "email"
    IBAN = "iban"
    PHONE = "phone"


@dataclass(frozen=True)
class PiiPattern:
    kind: PiiKind
    pattern: re.Pattern[str]
    placeholder: str
    keep: re.Pattern[str] | None = None


DATE_LIKE = re.compile(r"^\d{1,4}[-./]\d{1,2}[-./]\d{1,4}$")

PATTERNS: tuple[PiiPattern, ...] = (
    PiiPattern(PiiKind.EMAIL, re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+"), "[EMAIL]"),
    PiiPattern(
        PiiKind.IBAN,
        re.compile(r"\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,4})?\b"),
        "[IBAN]",
    ),
    PiiPattern(
        PiiKind.PHONE,
        re.compile(r"(?<![\w])\+?\d[\d\s().-]{7,}\d(?![\w])"),
        "[PHONE]",
        DATE_LIKE,
    ),
)


@dataclass(frozen=True)
class MaskResult:
    text: str
    counts: dict[PiiKind, int]

    @property
    def total(self) -> int:
        return sum(self.counts.values())


def mask_pii(text: str) -> MaskResult:
    counts = dict.fromkeys(PiiKind, 0)
    current = text
    for item in PATTERNS:

        def replace(match: re.Match[str], item: PiiPattern = item) -> str:
            if item.keep is not None and item.keep.match(match.group(0).strip()):
                return match.group(0)
            counts[item.kind] += 1
            return item.placeholder

        current = item.pattern.sub(replace, current)
    return MaskResult(current, counts)
