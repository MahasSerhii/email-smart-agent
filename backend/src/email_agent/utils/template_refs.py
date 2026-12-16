from dataclasses import dataclass
from uuid import UUID

from email_agent.constants.limits import SOURCE_MARKER, TONE_MARKER


@dataclass(frozen=True)
class TemplateRefs:
    source_ids: list[UUID]
    tone_id: UUID | None
    text: str


def resolve_references(
    content: str, sources: dict[str, UUID], tones: dict[str, UUID]
) -> TemplateRefs:
    lowered = content.lower()
    source_ids: list[UUID] = []
    tone_id: UUID | None = None
    out: list[str] = []
    index = 0
    while index < len(content):
        marker = _marker_at(content, index)
        names = sources if marker == SOURCE_MARKER else tones
        match = _name_at(lowered, index + len(marker), names) if marker else None
        if marker is None or match is None:
            out.append(content[index])
            index += 1
            continue
        name, found = match
        if marker == SOURCE_MARKER:
            if found not in source_ids:
                source_ids.append(found)
        elif tone_id is None:
            tone_id = found
        out.append(content[index + len(marker) : index + len(marker) + len(name)])
        index += len(marker) + len(name)
    return TemplateRefs(source_ids, tone_id, "".join(out))


def matches_triggers(triggers: list[str], text: str) -> bool:
    lowered = text.lower()
    return any(trigger.strip().lower() in lowered for trigger in triggers if trigger.strip())


def clean_triggers(raw: list[str]) -> list[str]:
    cleaned = (item.strip() for item in raw)
    return list(dict.fromkeys(item for item in cleaned if item))


def _marker_at(content: str, index: int) -> str | None:
    for marker in (SOURCE_MARKER, TONE_MARKER):
        if content.startswith(marker, index):
            return marker
    return None


def _name_at(lowered: str, start: int, names: dict[str, UUID]) -> tuple[str, UUID] | None:
    for name in sorted(names, key=len, reverse=True):
        end = start + len(name)
        if lowered.startswith(name.lower(), start) and (
            end >= len(lowered) or not lowered[end].isalnum()
        ):
            return name, names[name]
    return None
