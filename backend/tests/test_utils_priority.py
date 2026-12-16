from uuid import uuid4

from email_agent.constants.enums import LabelColor, PriorityRuleKind
from email_agent.models.priority import PriorityFacts, PriorityLevelRow, PriorityRuleRow
from email_agent.utils.priority import evaluate_priority, pick_level, rule_matches

OWNER = uuid4()


def _rule(
    kind: PriorityRuleKind, score: int, keywords: list[str] | None = None, enabled: bool = True
) -> PriorityRuleRow:
    return PriorityRuleRow(
        id=uuid4(),
        owner_id=OWNER,
        kind=kind,
        name=kind.value,
        score=score,
        keywords=keywords or [],
        enabled=enabled,
    )


def _level(name: str, min_score: int) -> PriorityLevelRow:
    return PriorityLevelRow(
        id=uuid4(), owner_id=OWNER, name=name, color=LabelColor.RED, min_score=min_score
    )


def _facts(
    text: str = "hello",
    age_hours: float = 1.0,
    rank: int = 1,
    attachment: bool = False,
) -> PriorityFacts:
    return PriorityFacts(text, age_hours, rank, attachment)


def test_a_new_email_is_one_that_arrived_within_a_day() -> None:
    rule = _rule(PriorityRuleKind.NEW_EMAIL, 10)
    assert rule_matches(rule, _facts(age_hours=23))
    assert not rule_matches(rule, _facts(age_hours=25))


def test_keywords_match_any_word_ignoring_case() -> None:
    rule = _rule(PriorityRuleKind.KEYWORDS, 30, ["URGENT", "refund"])
    assert rule_matches(rule, _facts(text="please refund me"))
    assert not rule_matches(rule, _facts(text="all fine"))
    assert not rule_matches(_rule(PriorityRuleKind.KEYWORDS, 30, [" "]), _facts(text="a b"))


def test_first_and_repeat_rules_follow_the_rank_of_the_sender_today() -> None:
    first = _rule(PriorityRuleKind.FIRST_FROM_SENDER_TODAY, 5)
    repeat = _rule(PriorityRuleKind.REPEAT_FROM_SENDER_TODAY, 20)
    assert rule_matches(first, _facts(rank=1))
    assert not rule_matches(first, _facts(rank=2))
    assert rule_matches(repeat, _facts(rank=3))
    assert not rule_matches(repeat, _facts(rank=1))


def test_the_attachment_rule_needs_an_attachment() -> None:
    rule = _rule(PriorityRuleKind.HAS_ATTACHMENT, 5)
    assert rule_matches(rule, _facts(attachment=True))
    assert not rule_matches(rule, _facts())


def test_the_level_is_the_highest_one_the_score_reaches() -> None:
    levels = [_level("Low", 0), _level("High", 40), _level("Medium", 20)]
    assert pick_level(levels, 25) == levels[2]
    assert pick_level(levels, 40) == levels[1]
    assert pick_level(levels, 0) == levels[0]
    assert pick_level([_level("High", 40)], 10) is None


def test_the_score_adds_the_enabled_rules_that_match_and_never_goes_below_zero() -> None:
    rules = [
        _rule(PriorityRuleKind.NEW_EMAIL, 10),
        _rule(PriorityRuleKind.KEYWORDS, 30, ["urgent"]),
        _rule(PriorityRuleKind.HAS_ATTACHMENT, 5, enabled=False),
        _rule(PriorityRuleKind.FIRST_FROM_SENDER_TODAY, -50),
    ]
    result = evaluate_priority(rules, [_level("Low", 0), _level("High", 30)], _facts("urgent"))
    assert result.score == 0
    assert [item.score for item in result.reasons] == [10, 30, -50]
    positive = evaluate_priority(
        rules[:2], [_level("Low", 0), _level("High", 30)], _facts("urgent")
    )
    assert positive.score == 40
    assert positive.level is not None
    assert positive.level.name == "High"
