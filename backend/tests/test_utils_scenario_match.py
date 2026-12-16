from uuid import UUID, uuid4

from email_agent.constants.enums import EmailCategory, ScenarioKind, Urgency
from email_agent.models.scenario_row import ScenarioRow
from email_agent.utils.scenario_match import MatchContext, matches


def scenario(**changes: object) -> ScenarioRow:
    base = ScenarioRow(
        id=uuid4(),
        owner_id=uuid4(),
        name="CRM",
        kind=ScenarioKind.FETCH,
        enabled=True,
        url="https://api.example.com",
        auth_header=None,
        auth_secret_enc=None,
        categories=[],
        urgencies=[],
        languages=[],
        mailbox_id=None,
        keyword="",
    )
    return base.model_copy(update=changes)


def context(**changes: object) -> MatchContext:
    base = MatchContext(EmailCategory.ORDER_STATUS, Urgency.NORMAL, "en", None, "Where is ORD-1?")
    values = {**base.__dict__, **changes}
    return MatchContext(
        values["category"],
        values["urgency"],
        values["language"],
        values["mailbox_id"],
        values["text"],
    )


def test_empty_conditions_match_everything() -> None:
    assert matches(scenario(), context())


def test_disabled_never_matches() -> None:
    assert not matches(scenario(enabled=False), context())


def test_category_urgency_and_language_filters() -> None:
    assert matches(scenario(categories=[EmailCategory.ORDER_STATUS]), context())
    assert not matches(scenario(categories=[EmailCategory.COMPLAINT]), context())
    assert not matches(scenario(urgencies=[Urgency.HIGH]), context())
    assert matches(scenario(languages=["cs", "en"]), context())
    assert not matches(scenario(languages=["cs"]), context())


def test_mailbox_filter() -> None:
    box: UUID = uuid4()
    assert matches(scenario(mailbox_id=box), context(mailbox_id=box))
    assert not matches(scenario(mailbox_id=box), context(mailbox_id=None))


def test_keyword_is_case_insensitive() -> None:
    assert matches(scenario(keyword="ord-1"), context())
    assert not matches(scenario(keyword="refund"), context())
