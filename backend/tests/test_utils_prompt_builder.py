from email_agent.constants.enums import EmailCategory, Urgency
from email_agent.models.agent import Classification, Observation
from email_agent.utils.prompt_builder import (
    ActPromptInput,
    MaskedAttachment,
    MaskedEmail,
    build_act_prompt,
    build_classify_prompt,
)

EMAIL = MaskedEmail("Anna <a@b.cz>", "Order", "Where is it?")


def test_classify_prompt_wraps_untrusted_email() -> None:
    prompt = build_classify_prompt(EMAIL)
    assert "TASK: classify" in prompt.system
    assert "<email>" in prompt.user
    assert "Sender name: Anna" in prompt.user


def test_act_prompt_lists_tools_and_observations() -> None:
    prompt = build_act_prompt(
        ActPromptInput(
            email=EMAIL,
            classification=Classification(
                category=EmailCategory.ORDER_STATUS, urgency=Urgency.NORMAL, language="en"
            ),
            tone="Formal",
            tone_guide="formal and polite",
            instruction="Mention the tracking number",
            observations=[Observation("lookup_order", True, "{}")],
            steps_left=3,
        )
    )
    assert "TASK: act" in prompt.system
    assert "lookup_order" in prompt.system
    assert "Tone: formal (formal and polite)" in prompt.user
    assert "Reviewer instruction: Mention the tracking number" in prompt.user
    assert "1. lookup_order ok: {}" in prompt.user
    assert "Tool calls left: 3" in prompt.user


def test_attachments_are_listed_inside_the_email_block_and_capped() -> None:
    email = MaskedEmail(
        "Anna <a@b.cz>",
        "Order",
        "See file",
        (MaskedAttachment("a.txt", "text", "x" * 9000),),
    )
    prompt = build_classify_prompt(email)
    assert "[text: a.txt]" in prompt.user
    assert "Attachments (untrusted" in prompt.user
    assert len(prompt.user) < 7000
    assert prompt.user.rstrip().endswith("</email>")


def test_prompt_without_attachments_is_unchanged() -> None:
    assert "Attachments" not in build_classify_prompt(EMAIL).user


def _act_prompt_for(language: str) -> str:
    return build_act_prompt(
        ActPromptInput(
            email=EMAIL,
            classification=Classification(
                category=EmailCategory.OTHER, urgency=Urgency.NORMAL, language=language
            ),
            tone="Friendly",
            tone_guide="warm",
            instruction="",
            observations=[],
            steps_left=2,
        )
    ).user


def test_act_prompt_names_the_reply_language() -> None:
    assert "Reply language: Czech." in _act_prompt_for("cs")
    assert "Reply language: fr." in _act_prompt_for("fr")


def test_act_prompt_shows_the_reply_text_only_when_present() -> None:
    def build(reply_text: str) -> str:
        return build_act_prompt(
            ActPromptInput(
                email=EMAIL,
                classification=Classification(
                    category=EmailCategory.ORDER_STATUS, urgency=Urgency.NORMAL, language="en"
                ),
                tone="Formal",
                tone_guide="",
                instruction=None,
                observations=[],
                steps_left=3,
                reply_text=reply_text,
            )
        ).user

    assert "Reply text (facts and wording you may use): We ship in 2 days" in build(
        "We ship in 2 days"
    )
    assert "Reply text" not in build("")


def test_the_no_invention_rules_follow_the_setting() -> None:
    def build(strict_facts: bool) -> str:
        return build_act_prompt(
            ActPromptInput(
                email=EMAIL,
                classification=Classification(
                    category=EmailCategory.ORDER_STATUS, urgency=Urgency.NORMAL, language="en"
                ),
                tone="Formal",
                tone_guide="",
                instruction=None,
                observations=[],
                steps_left=3,
                strict_facts=strict_facts,
            )
        ).system

    assert "Never invent or guess a link" in build(True)
    assert "Never invent or guess a link" not in build(False)
