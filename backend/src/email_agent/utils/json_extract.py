import json

from email_agent.models.json_types import JsonValue

OPEN = "{"
CLOSE = "}"
QUOTE = '"'
ESCAPE = "\\"
NOT_FOUND = -1


def _end_of_object(text: str, start: int) -> int:
    depth = 0
    in_string = False
    escaped = False
    for index in range(start, len(text)):
        char = text[index]
        if in_string:
            if escaped:
                escaped = False
            elif char == ESCAPE:
                escaped = True
            elif char == QUOTE:
                in_string = False
        elif char == QUOTE:
            in_string = True
        elif char == OPEN:
            depth += 1
        elif char == CLOSE:
            depth -= 1
            if depth == 0:
                return index
    return NOT_FOUND


def extract_json_object(text: str) -> JsonValue | None:
    start = text.find(OPEN)
    if start == NOT_FOUND:
        return None
    end = _end_of_object(text, start)
    if end == NOT_FOUND:
        return None
    try:
        parsed: JsonValue = json.loads(text[start : end + 1], strict=False)
    except json.JSONDecodeError:
        return None
    return parsed
