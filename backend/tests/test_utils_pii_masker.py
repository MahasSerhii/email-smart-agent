from email_agent.utils.pii_masker import PiiKind, mask_pii


def test_masks_email_addresses() -> None:
    result = mask_pii("Write to anna@example.com please")
    assert result.text == "Write to [EMAIL] please"
    assert result.counts[PiiKind.EMAIL] == 1


def test_masks_iban() -> None:
    result = mask_pii("IBAN DE89 3704 0044 0532 0130 00 is mine")
    assert "[IBAN]" in result.text
    assert result.counts[PiiKind.IBAN] == 1


def test_masks_phone_numbers() -> None:
    result = mask_pii("Call +420 771 259 182 today")
    assert "[PHONE]" in result.text


def test_keeps_dates_and_order_numbers() -> None:
    text = "Order ORD-1001 on 2026-12-14"
    assert mask_pii(text).text == text


def test_total_counts_everything() -> None:
    assert mask_pii("a@b.cz and c@d.cz").total == 2
