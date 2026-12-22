from uuid import UUID

import httpx

from email_agent.constants.enums import AuditAction, EmailSource, Locale, RunStatus, TemplateKind
from email_agent.constants.instruction import InstructionSource
from email_agent.constants.screening import SCREENING_STEP_NAME
from email_agent.container import Container
from email_agent.models.screening import ScreeningRules
from email_agent.services.emails_service import RunOptions
from tests.conftest import container_with, make_settings
from tests.helpers import ScriptedProvider, mail, submit_and_run

EMPTY_RULES: dict[str, list[str]] = {
    "ignoreKeywords": [],
    "ignoreDomains": [],
    "acceptKeywords": [],
    "acceptDomains": [],
}


async def test_the_policy_is_empty_by_default(client: httpx.AsyncClient) -> None:
    body = (await client.get("/api/agent-policy")).json()
    assert body == {
        "prompt": "",
        "replyLanguage": None,
        "rules": EMPTY_RULES,
        "signOff": "",
        "strictFacts": True,
    }


async def test_the_policy_is_saved_and_cleaned(client: httpx.AsyncClient) -> None:
    rules = {
        **EMPTY_RULES,
        "ignoreKeywords": [" Delivery ", "delivery"],
        "ignoreDomains": ["@Spam.com"],
    }
    saved = await client.put(
        "/api/agent-policy",
        json={"prompt": " Only answer about items. ", "replyLanguage": "cs", "rules": rules},
    )
    assert saved.status_code == 200
    body = saved.json()
    assert body["prompt"] == "Only answer about items."
    assert body["replyLanguage"] == "cs"
    assert body["rules"]["ignoreKeywords"] == ["delivery"]
    assert body["rules"]["ignoreDomains"] == ["spam.com"]
    assert (await client.get("/api/agent-policy")).json() == body


async def test_an_ignored_email_gets_no_draft_and_one_audit_row(
    container: Container, owner: UUID
) -> None:
    rules = (await container.policy.current()).rules.model_copy(
        update={"ignore_keywords": ["delivery"]}
    )
    await container.policy.update("", None, rules)
    email_id = await submit_and_run(container, owner, mail("Delivery", "When is my delivery?"))
    detail = await container.emails.detail(owner, email_id)
    assert detail.run is not None
    assert detail.run.status is RunStatus.ESCALATED
    assert detail.draft is None
    assert [row.action for row in detail.audit if row.action is AuditAction.EMAIL_IGNORED]
    assert not [step for step in detail.steps if step.name == "classify"]
    assert [step.name for step in detail.steps] == [SCREENING_STEP_NAME]
    assert (await container.overview.get(owner, None)).ignored == 1


async def test_a_reviewer_instruction_bypasses_the_filters(
    container: Container, owner: UUID
) -> None:
    rules = (await container.policy.current()).rules.model_copy(
        update={"ignore_keywords": ["delivery"]}
    )
    await container.policy.update("", None, rules)
    email_id = await container.emails.submit(
        owner,
        mail("Delivery", "When is my delivery?"),
        EmailSource.PASTE,
        RunOptions(instruction="Answer it anyway"),
    )
    await container.worker.drain()
    assert (await container.emails.detail(owner, email_id)).draft is not None


async def test_a_default_template_does_not_bypass_the_filters(
    container: Container, owner: UUID
) -> None:
    template = await container.templates.create(
        owner, TemplateKind.INSTRUCTION, "Call", "Offer a short call"
    )
    await container.templates.set_default(owner, template.id, True)
    rules = (await container.policy.current()).rules.model_copy(
        update={"ignore_domains": ["example.com"]}
    )
    await container.policy.update("", None, rules)
    email_id = await submit_and_run(container, owner, mail("Banana", "What is a banana?"))
    detail = await container.emails.detail(owner, email_id)
    assert detail.run is not None
    assert detail.run.instruction_source is InstructionSource.DEFAULT
    assert detail.run.status is RunStatus.ESCALATED
    assert detail.draft is None
    await container.policy.update("", None, ScreeningRules())


async def test_the_policy_and_fixed_language_reach_the_prompt(owner: UUID) -> None:
    provider = ScriptedProvider(
        classify={"category": "other", "urgency": "normal", "language": "en"}
    )
    local = container_with(make_settings(), provider)
    await local.db.open()
    await local.policy.update(
        "Reply only to questions about items.", Locale.CS, (await local.policy.current()).rules
    )
    await submit_and_run(local, owner, mail("Boots", "Do you have boots?"))
    act = provider.prompts[-1].user
    assert "Reply only to questions about items." in act
    assert "Reply language: Czech" in act
    await local.crm.close()
    await local.db.close()


async def test_the_sign_off_is_saved_trimmed(client: httpx.AsyncClient) -> None:
    saved = await client.put(
        "/api/agent-policy",
        json={
            "prompt": "",
            "replyLanguage": None,
            "rules": EMPTY_RULES,
            "signOff": "  Northpath team ",
        },
    )
    assert saved.json()["signOff"] == "Northpath team"


async def test_strict_facts_can_be_switched_off(client: httpx.AsyncClient) -> None:
    payload = {"prompt": "", "replyLanguage": None, "rules": EMPTY_RULES, "strictFacts": False}
    body = (await client.put("/api/agent-policy", json=payload)).json()
    assert body["strictFacts"] is False
    assert (await client.get("/api/agent-policy")).json()["strictFacts"] is False
