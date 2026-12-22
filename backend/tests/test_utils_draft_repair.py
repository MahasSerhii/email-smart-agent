from datetime import date

from email_agent.utils.draft_repair import repair_draft

TODAY = date(2026, 12, 18)
EVIDENCE = "Order ORD-2001 Trail Gloves M shipped 2026-12-10 tracking PB555000111 carrier PostBox"
BODY = (
    "Hello Anna,\n\n"
    "Your order ORD-2001 has shipped with tracking number PB555000111. "
    "Use code FREE100 to get a refund of 100%.\n\n"
    "Best regards,\nCustomer Care"
)


def test_the_unbacked_sentence_is_removed_and_the_rest_kept() -> None:
    repaired = repair_draft(BODY, EVIDENCE, "", TODAY)
    assert repaired is not None
    assert "PB555000111" in repaired
    assert "FREE100" not in repaired
    assert repaired.startswith("Hello Anna,")
    assert repaired.endswith("Customer Care")


def test_a_clean_draft_needs_no_repair() -> None:
    clean = "Hello Anna,\n\nYour order ORD-2001 has shipped with PostBox.\n\nBest regards"
    assert repair_draft(clean, EVIDENCE, "", TODAY) is None


def test_a_draft_with_nothing_left_is_not_repaired() -> None:
    body = "Hello Anna,\n\nUse code FREE100 for a full refund today.\n\nBest regards"
    assert repair_draft(body, EVIDENCE, "", TODAY) is None
