from datetime import UTC, datetime
from uuid import uuid4

from email_agent.constants.enums import RunStatus, ToolName
from email_agent.constants.instruction import InstructionSource
from email_agent.models.agent import Observation
from email_agent.models.domain import RunRow
from email_agent.utils.grounding import (
    evidence_instruction,
    has_evidence,
    holding_content,
    output_is_grounded,
)


def test_an_empty_knowledge_base_search_is_not_data() -> None:
    assert not output_is_grounded(ToolName.SEARCH_KNOWLEDGE_BASE, {"query": "x", "hits": []})
    assert output_is_grounded(ToolName.SEARCH_KNOWLEDGE_BASE, {"hits": [{"slug": "a"}]})


def test_other_tools_count_as_data_even_when_the_answer_is_no() -> None:
    assert output_is_grounded(ToolName.LOOKUP_ORDER, {"found": False})
    assert output_is_grounded(ToolName.CHECK_CALENDAR, {"freeSlots": []})


def test_evidence_comes_from_a_grounded_observation_or_an_instruction() -> None:
    plain = [Observation("search_knowledge_base", True, "{}")]
    grounded = [Observation("lookup_order", True, "{}", grounded=True)]
    assert not has_evidence(plain, "")
    assert not has_evidence(plain, None)
    assert has_evidence(grounded, "")
    assert has_evidence(plain, "Offer a refund")


def test_holding_reply_follows_the_language_and_falls_back_to_english() -> None:
    english = holding_content("en", "Warranty")
    assert english.subject == "Re: Warranty"
    assert "we will reply by email" in english.body
    assert holding_content("cs", "Re: Záruka").subject == "Re: Záruka"
    assert "e-mailem" in holding_content("cs", "Záruka").body
    assert "we will reply by email" in holding_content("fr", "Garantie").body


def _run(source: InstructionSource, reply_text: str = "") -> RunRow:
    return RunRow(
        id=uuid4(),
        email_id=uuid4(),
        status=RunStatus.RUNNING,
        tone="Friendly",
        tone_guide="",
        instruction="Offer a short call",
        instruction_source=source,
        reply_text=reply_text,
        total_tokens=0,
        cost_usd=0,
        error=None,
        started_at=None,
        finished_at=None,
        created_at=datetime.now(UTC),
    )


def test_only_a_reviewer_instruction_or_a_matched_reply_text_counts_as_evidence() -> None:
    assert evidence_instruction(_run(InstructionSource.REVIEWER)) == "Offer a short call"
    assert evidence_instruction(_run(InstructionSource.MATCHED)) is None
    assert evidence_instruction(_run(InstructionSource.MATCHED, "We ship in 2 days")) == (
        "We ship in 2 days"
    )
    assert evidence_instruction(_run(InstructionSource.DEFAULT)) is None
    assert evidence_instruction(_run(InstructionSource.NONE)) is None


def test_a_cyrillic_name_is_not_used_in_a_czech_greeting() -> None:
    content = holding_content("cs", "Cena", "Серж Магас <serge@example.com>")
    assert content.body.startswith("Dobrý den,\n")
    assert "Zákaznická podpora" in content.body


def test_a_cyrillic_name_is_used_in_a_ukrainian_greeting() -> None:
    content = holding_content("uk", "Ціна", "Серж Магас <serge@example.com>")
    assert content.body.startswith("Добрий день, Серж!")
