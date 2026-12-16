from collections.abc import Sequence

from email_agent.constants.enums import PriorityRuleKind
from email_agent.constants.limits import NEW_EMAIL_HOURS
from email_agent.models.priority import (
    PriorityFacts,
    PriorityLevelRow,
    PriorityReason,
    PriorityResult,
    PriorityRuleRow,
)


def rule_matches(rule: PriorityRuleRow, facts: PriorityFacts) -> bool:
    match rule.kind:
        case PriorityRuleKind.NEW_EMAIL:
            return facts.age_hours <= NEW_EMAIL_HOURS
        case PriorityRuleKind.KEYWORDS:
            return any(word.lower() in facts.text for word in rule.keywords if word.strip())
        case PriorityRuleKind.FIRST_FROM_SENDER_TODAY:
            return facts.sender_rank_today == 1
        case PriorityRuleKind.REPEAT_FROM_SENDER_TODAY:
            return facts.sender_rank_today > 1
        case PriorityRuleKind.HAS_ATTACHMENT:
            return facts.has_attachment


def pick_level(levels: Sequence[PriorityLevelRow], score: int) -> PriorityLevelRow | None:
    reached = [level for level in levels if level.min_score <= score]
    return max(reached, key=lambda level: level.min_score, default=None)


def evaluate_priority(
    rules: Sequence[PriorityRuleRow], levels: Sequence[PriorityLevelRow], facts: PriorityFacts
) -> PriorityResult:
    reasons = [
        PriorityReason(rule.id, rule.name, rule.score)
        for rule in rules
        if rule.enabled and rule_matches(rule, facts)
    ]
    score = max(0, sum(reason.score for reason in reasons))
    return PriorityResult(score, pick_level(levels, score), reasons)
