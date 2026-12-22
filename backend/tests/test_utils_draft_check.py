from datetime import date

from email_agent.utils.draft_check import (
    PAST_DATE,
    PROMISES_CALL,
    UNKNOWN_CODE,
    UNKNOWN_CONTACT,
    UNKNOWN_LINK,
    UNKNOWN_ORDER,
    UNKNOWN_SKILL,
    UNKNOWN_SLOT,
    UNSUPPORTED_PROGRESS,
    WRONG_WEEKDAY,
    check_draft,
    dates_in,
)

TODAY = date(2026, 12, 17)
DATA = "orderId ORD-2001 status shipped tracking PB123 estimatedDelivery 2026-12-16 price 99 EUR"


def test_a_reply_that_only_uses_the_data_passes() -> None:
    draft = "Your order ORD-2001 shipped, tracking PB123. It costs 99 EUR. Due 2026-12-16."
    assert check_draft(draft, DATA, "", TODAY) == []


def test_an_invented_discount_code_and_percentage_are_caught() -> None:
    draft = "Use code SUMMER50 for 50% off."
    assert check_draft(draft, DATA, "give me a 50% code SUMMER50", TODAY) == [UNKNOWN_CODE]


def test_an_order_number_that_is_not_in_the_data_or_the_email_is_caught() -> None:
    assert check_draft("Orders ORD-3001 and ORD-2001", DATA, "my order", TODAY) == [UNKNOWN_ORDER]


def test_a_shortened_order_number_is_caught() -> None:
    assert check_draft("About ORD-03", "ORD-2003 shipped", "ORD-2003", TODAY) == [UNKNOWN_ORDER]


def test_an_order_number_typed_by_the_customer_may_be_repeated() -> None:
    assert check_draft("We cannot see ORD-9999", "", "where is ORD-9999", TODAY) == []


def test_a_proposed_time_slot_in_the_past_is_caught() -> None:
    draft = "We could talk on Tuesday, December 12th at 10:00 AM."
    assert PAST_DATE in check_draft(draft, "", "", TODAY)


def test_a_future_date_with_the_wrong_weekday_is_caught() -> None:
    draft = "How about Tuesday, December 21st?"
    assert check_draft(draft, "", "", TODAY) == [WRONG_WEEKDAY]


def test_a_future_date_with_the_right_weekday_still_needs_a_source() -> None:
    assert check_draft("How about Tuesday, December 22nd?", "", "", TODAY) == [UNKNOWN_SLOT]
    assert check_draft("How about Tuesday, December 22nd?", "", "Free on 22 December", TODAY) == []


def test_dates_are_read_in_several_forms() -> None:
    found = {item for item, _ in dates_in("2026-12-24, 3 January 2027 and Dec 30", TODAY)}
    assert found == {date(2026, 12, 24), date(2027, 1, 3), date(2026, 12, 30)}


def test_a_tracking_number_written_with_a_hyphen_is_accepted() -> None:
    evidence = "tracking: PB555000111, order_id: ORD-2001"
    assert check_draft("Tracking PB-555000111 for ORD-2001", evidence, "", TODAY) == []


def test_a_shortened_order_number_is_still_rejected() -> None:
    assert UNKNOWN_ORDER in check_draft("Order ORD-03 shipped", "order_id: ORD-2003", "", TODAY)


def test_an_invented_call_slot_is_rejected() -> None:
    draft = "Which suits you: 17 December from 10:00 to 12:00 or 18 December from 14:00?"
    assert UNKNOWN_SLOT in check_draft(draft, DATA, "what products?", TODAY)


def test_a_slot_from_the_calendar_data_is_accepted() -> None:
    evidence = "free: 2026-12-18 14:00-15:00"
    assert check_draft("We can talk on 18 December at 14:00.", evidence, "", TODAY) == []


def test_a_call_promise_without_a_booked_time_is_flagged() -> None:
    draft = "Thank you. I can call you shortly."
    assert PROMISES_CALL in check_draft(draft, "orderId ORD-2002", "", date(2026, 12, 18))


def test_a_call_with_a_time_from_the_calendar_is_allowed() -> None:
    draft = "I can call you on 2026-12-21 at 10:00."
    evidence = "free 2026-12-21 10:00-10:30"
    assert PROMISES_CALL not in check_draft(draft, evidence, "", date(2026, 12, 18))


def test_every_wording_of_a_vague_contact_promise_is_flagged() -> None:
    phrasings = [
        "A colleague will be in touch shortly.",
        "I will get back to you with a suitable time.",
        "I will check my calendar and get back to you with a suitable time for a call.",
        "Someone will call you tomorrow.",
        "We will contact you soon.",
        "I can give you a call.",
        "We will reach out to you.",
    ]
    for text in phrasings:
        assert PROMISES_CALL in check_draft(text, "orderId ORD-2002", "", date(2026, 12, 18)), text


def test_a_reply_that_only_states_the_status_passes() -> None:
    draft = "Your order ORD-2002 is processing."
    assert check_draft(draft, "orderId ORD-2002 status processing", "", date(2026, 12, 18)) == []


def test_effort_and_timeline_claims_that_are_not_in_the_data_are_flagged() -> None:
    draft = "We are working on getting it shipped out as soon as possible."
    problems = check_draft(draft, "orderId ORD-2002 status processing", "", date(2026, 12, 18))
    assert UNSUPPORTED_PROGRESS in problems


def test_a_timeline_that_the_data_states_is_allowed() -> None:
    draft = "It will ship as soon as possible."
    evidence = "Shipping: as soon as possible after payment"
    assert UNSUPPORTED_PROGRESS not in check_draft(draft, evidence, "", date(2026, 12, 18))


def test_a_czech_decimal_comma_matches_a_decimal_point_in_the_data() -> None:
    problems = check_draft(
        "Cena je 34,90 EUR.", "Trail Gloves price: 34.90 EUR", "", date(2026, 12, 20)
    )
    assert UNKNOWN_CODE not in problems


def test_a_price_missing_from_the_data_is_still_flagged() -> None:
    problems = check_draft("Cena je 35,90 EUR.", "price: 34.90 EUR", "", date(2026, 12, 20))
    assert UNKNOWN_CODE in problems


def test_thousands_separators_and_trailing_zeros_are_normalised() -> None:
    problems = check_draft(
        "Total 1.200,00 EUR, 15 %", "total 1200 EUR; discount 15%", "", date(2026, 12, 20)
    )
    assert UNKNOWN_CODE not in problems


def test_a_link_to_a_site_that_is_not_in_the_data_is_flagged() -> None:
    today = date(2026, 12, 20)
    evidence = "Portfolio: https://serhiimahas.com/ has projects"
    wrong = "You can find it [here](https://serhii-mahas.com/cv)."
    right = "See https://serhiimahas.com/projects for more."
    assert UNKNOWN_LINK in check_draft(wrong, evidence, "", today)
    assert UNKNOWN_LINK not in check_draft(right, evidence, "", today)
    assert UNKNOWN_LINK not in check_draft("Write to me at serhii@example.com", evidence, "", today)
    assert UNKNOWN_LINK not in check_draft("See www.serhiimahas.com", evidence, "", today)


def test_experience_with_something_missing_from_the_data_is_flagged() -> None:
    today = date(2026, 12, 20)
    evidence = "Full-stack work with React, Next.js and Node.js"
    echo = "Has he done a blockchain audit in Rust?"
    assert UNKNOWN_SKILL in check_draft("I have experience with Rust.", evidence, echo, today)
    assert UNKNOWN_SKILL not in check_draft("I have experience with React.", evidence, echo, today)
    assert UNKNOWN_SKILL not in check_draft(
        "I have experience in building apps.", evidence, "", today
    )


def test_an_email_address_or_phone_number_that_is_not_in_the_data_is_flagged() -> None:
    today = date(2026, 12, 20)
    evidence = "Write to hello@serhiimahas.com or call +420 771 259 182"
    assert UNKNOWN_CONTACT in check_draft("Mail me at serhii@gmail.com", evidence, "", today)
    assert UNKNOWN_CONTACT in check_draft("Call +420 123 456 789", evidence, "", today)
    assert UNKNOWN_CONTACT not in check_draft("Mail HELLO@serhiimahas.com", evidence, "", today)
    assert UNKNOWN_CONTACT not in check_draft("Call +420 771 259 182", evidence, "", today)
    assert UNKNOWN_CONTACT not in check_draft("Hi anna@x.com", evidence, "From anna@x.com", today)


def test_invented_details_are_ignored_when_strict_facts_is_off() -> None:
    today = date(2026, 12, 20)
    draft = "See https://other.example/cv or mail a@b.com. I have experience with Rust."
    assert check_draft(draft, "Portfolio", "", today)
    assert check_draft(draft, "Portfolio", "", today, strict_facts=False) == []
