from dataclasses import dataclass
from uuid import UUID

from email_agent.constants.enums import EmailCategory, Urgency
from email_agent.models.scenario_row import ScenarioRow


@dataclass(frozen=True)
class MatchContext:
    category: EmailCategory | None
    urgency: Urgency | None
    language: str | None
    mailbox_id: UUID | None
    text: str


def matches(scenario: ScenarioRow, context: MatchContext) -> bool:
    if not scenario.enabled:
        return False
    if scenario.categories and context.category not in scenario.categories:
        return False
    if scenario.urgencies and context.urgency not in scenario.urgencies:
        return False
    if scenario.languages and context.language not in scenario.languages:
        return False
    if scenario.mailbox_id is not None and context.mailbox_id != scenario.mailbox_id:
        return False
    keyword = scenario.keyword.strip().lower()
    return not keyword or keyword in context.text.lower()
