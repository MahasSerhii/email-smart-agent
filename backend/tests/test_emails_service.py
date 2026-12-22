import re
from datetime import date
from uuid import UUID, uuid4

import pytest

from email_agent.constants.enums import EmailSource, RunStatus
from email_agent.container import Container
from email_agent.exceptions import (
    EmailNotFoundError,
    EmailTooLargeError,
    RunInProgressError,
    TooManyEmailsError,
    UnsupportedFileTypeError,
)
from email_agent.models.upload import Upload
from tests.conftest import container_with, make_settings
from tests.helpers import DEFAULT_OPTIONS, ScriptedProvider, latest_run, mail, submit_and_run


async def test_oversized_email_is_rejected(container: Container, owner: UUID) -> None:
    local = container_with(make_settings(MAX_EMAIL_CHARS=50), ScriptedProvider())
    with pytest.raises(EmailTooLargeError):
        await local.emails.submit(owner, "x" * 51, EmailSource.PASTE, DEFAULT_OPTIONS)


async def test_email_limit_per_owner(container: Container, owner: UUID) -> None:
    local = container_with(make_settings(MAX_EMAILS=1), ScriptedProvider())
    await local.db.open()
    await local.emails.submit(owner, mail("a", "b"), EmailSource.PASTE, DEFAULT_OPTIONS)
    with pytest.raises(TooManyEmailsError):
        await local.emails.submit(owner, mail("c", "d"), EmailSource.PASTE, DEFAULT_OPTIONS)
    await local.crm.close()
    await local.db.close()


async def test_follow_up_in_existing_thread_ignores_limit(
    container: Container, owner: UUID
) -> None:
    local = container_with(make_settings(MAX_EMAILS=1), ScriptedProvider())
    await local.db.open()
    root = "From: Anna <anna@example.com>\nSubject: Order\nMessage-ID: <root@x>\n\nfirst\n"
    await local.emails.submit(owner, root, EmailSource.PASTE, DEFAULT_OPTIONS)
    reply = (
        "From: Anna <anna@example.com>\nSubject: Re: Order\nMessage-ID: <r2@x>\n"
        "In-Reply-To: <root@x>\nReferences: <root@x>\n\nsecond\n"
    )
    await local.emails.submit(owner, reply, EmailSource.PASTE, DEFAULT_OPTIONS)
    await local.crm.close()
    await local.db.close()


async def test_upload_requires_eml_extension(container: Container, owner: UUID) -> None:
    async def read() -> bytes:
        return b"x"

    with pytest.raises(UnsupportedFileTypeError):
        await container.emails.submit_upload(owner, Upload("note.txt", read), DEFAULT_OPTIONS)


async def test_eml_upload_is_parsed(container: Container, owner: UUID) -> None:
    async def read() -> bytes:
        return mail("Uploaded", "Body text").encode()

    email_id = await container.emails.submit_upload(owner, Upload("a.EML", read), DEFAULT_OPTIONS)
    detail = await container.emails.detail(owner, email_id)
    assert detail.email.subject == "Uploaded"
    assert detail.email.source is EmailSource.EML


async def test_emails_are_private_to_their_owner(container: Container, owner: UUID) -> None:
    email_id = await submit_and_run(container, owner, mail("Hi", "Hello"))
    with pytest.raises(EmailNotFoundError):
        await container.emails.detail(uuid4(), email_id)
    assert await container.emails.list_all(uuid4()) == []


async def test_list_shows_run_and_draft_status(container: Container, owner: UUID) -> None:
    await submit_and_run(container, owner, mail("Hi", "Hello"))
    rows = await container.emails.list_all(owner)
    assert rows[0].run_status is RunStatus.COMPLETED
    assert rows[0].draft_status == "pending"


async def test_rerun_creates_a_new_run(container: Container, owner: UUID) -> None:
    email_id = await submit_and_run(container, owner, mail("Hi", "Hello"))
    await container.emails.rerun(owner, email_id, DEFAULT_OPTIONS)
    await container.worker.drain()
    run = await latest_run(container, owner, email_id)
    assert run.status is RunStatus.COMPLETED


async def test_rerun_is_refused_while_a_run_is_active(container: Container, owner: UUID) -> None:
    email_id = await container.emails.submit(
        owner, mail("Hi", "Hello"), EmailSource.PASTE, DEFAULT_OPTIONS
    )
    with pytest.raises(RunInProgressError):
        await container.emails.rerun(owner, email_id, DEFAULT_OPTIONS)


async def test_delete_removes_everything(container: Container, owner: UUID) -> None:
    email_id = await submit_and_run(container, owner, mail("Hi", "Hello"))
    await container.emails.remove(owner, email_id)
    with pytest.raises(EmailNotFoundError):
        await container.emails.remove(owner, email_id)
    assert await container.emails.list_all(owner) == []


async def test_demo_load_adds_the_data_files_and_queues_the_emails(
    container: Container, owner: UUID
) -> None:
    ids = await container.demo.load(owner, DEFAULT_OPTIONS)
    assert len(ids) == container.meta.meta().demo_email_count
    names = {row.name for row in await container.sources.list_all(owner)}
    assert names == {"orders", "items", "website"}
    await container.worker.drain()
    rows = await container.emails.list_all(owner)
    assert all(row.run_status is not None for row in rows)


async def test_loading_the_demo_twice_does_not_duplicate_the_data_files(
    container: Container, owner: UUID
) -> None:
    await container.demo.load(owner, DEFAULT_OPTIONS)
    await container.demo.load(owner, DEFAULT_OPTIONS)
    assert len(await container.sources.list_all(owner)) == 3


async def test_maintenance_removes_old_emails_and_stale_runs(
    container: Container, owner: UUID
) -> None:
    email_id = await container.emails.submit(
        owner, mail("Hi", "Hello"), EmailSource.PASTE, DEFAULT_OPTIONS
    )
    await container.db.execute("UPDATE emails SET received_at = now() - interval '30 days'")
    await container.worker.maintain()
    assert await container.emails.list_all(owner) == []
    assert email_id


async def test_no_demo_reply_promises_a_call_or_contact_without_a_booked_time(
    container: Container, owner: UUID
) -> None:
    container.calendar.pin_today(date(2026, 12, 10))
    await container.demo.load(owner, DEFAULT_OPTIONS)
    await container.worker.drain()
    promise = re.compile(r"\b(?:call|phone)\b|be in touch", re.IGNORECASE)
    clock = re.compile(r"\b\d{1,2}:\d{2}\b")
    for row in await container.emails.list_all(owner):
        draft = (await container.emails.detail(owner, row.id)).draft
        if draft is None:
            continue
        assert not promise.search(draft.body) or clock.search(draft.body), draft.body
