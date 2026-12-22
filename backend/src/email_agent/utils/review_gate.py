from collections.abc import Sequence

from email_agent.constants.enums import ToolName
from email_agent.models.agent import Observation

LOOKUP_TOOLS = frozenset({str(ToolName.LOOKUP_ORDER), str(ToolName.SEARCH_KNOWLEDGE_BASE)})
CHECK_FAILED = "The draft mentions values that are not in the data, so a person must check it."
NO_DATA = "The reply was written without a data lookup, so a person must check it."
EMPTY_LOOKUP = "A lookup found nothing, so a person must check the reply."


def review_reason(observations: Sequence[Observation], problems: Sequence[str]) -> str | None:
    if problems:
        return CHECK_FAILED
    if not any(item.ok and item.grounded and not item.empty for item in observations):
        return NO_DATA
    if any(item.tool in LOOKUP_TOOLS and not (item.ok and not item.empty) for item in observations):
        return EMPTY_LOOKUP
    return None
