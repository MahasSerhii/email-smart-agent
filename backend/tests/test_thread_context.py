from uuid import UUID

from email_agent.constants.enums import EmailSource
from email_agent.constants.thread import THREAD_CONTEXT_LIMIT, THREAD_STEP_NAME
from tests.conftest import container_with, make_settings
from tests.helpers import DEFAULT_OPTIONS, ScriptedProvider, mail


async def test_earlier_thread_messages_reach_the_prompt(owner: UUID) -> None:
    provider = ScriptedProvider()
    local = container_with(make_settings(), provider)
    await local.db.open()
    await local.kb.load()
    for index in range(THREAD_CONTEXT_LIMIT + 2):
        subject = "Gloves question" if index == 0 else "Re: Gloves question"
        raw = mail(subject, f"Message number {index} about gloves, order ORD-1001")
        await local.emails.submit(owner, raw, EmailSource.PASTE, DEFAULT_OPTIONS)
        await local.worker.drain()
    last = provider.prompts[-1].user
    assert "Earlier messages in this thread" in last
    assert "Message number 5" in last
    assert "Message number 0" not in last
    assert last.count("- Customer (") == THREAD_CONTEXT_LIMIT
    await local.crm.close()
    await local.db.close()


async def test_first_email_has_no_thread_step(owner: UUID) -> None:
    provider = ScriptedProvider()
    local = container_with(make_settings(), provider)
    await local.db.open()
    email_id = await local.emails.submit(
        owner, mail("Fresh topic", "A brand new question"), EmailSource.PASTE, DEFAULT_OPTIONS
    )
    await local.worker.drain()
    detail = await local.emails.detail(owner, email_id)
    assert THREAD_STEP_NAME not in [step.name for step in detail.steps]
    await local.crm.close()
    await local.db.close()


async def test_quoted_text_of_earlier_messages_stays_out_of_the_prompt(owner: UUID) -> None:
    provider = ScriptedProvider()
    local = container_with(make_settings(), provider)
    await local.db.open()
    await local.kb.load()
    first = mail("Gloves question", "Where is my order ORD-1001?")
    quoted = "Thanks\n\nчт, 17 дек. 2026 г. в 10:00, Care <care@example.com>:\n> Здравствуйте, ваш заказ отправлен"
    second = mail("Re: Gloves question", quoted)
    third = mail("Re: Gloves question", "And the carrier?")
    for raw in (first, second, third):
        await local.emails.submit(owner, raw, EmailSource.PASTE, DEFAULT_OPTIONS)
        await local.worker.drain()
    last = provider.prompts[-1].user
    assert "Thanks" in last
    assert "Здравствуйте" not in last
    await local.crm.close()
    await local.db.close()
