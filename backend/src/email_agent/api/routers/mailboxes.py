from uuid import UUID

from fastapi import APIRouter, Response, status

from email_agent.api.deps import ContainerDep, OwnerDep
from email_agent.api.mappers import to_connection_view, to_mailbox_view
from email_agent.api.schemas.errors import ErrorBody
from email_agent.api.schemas.mailboxes import (
    ConnectionRequest,
    ConnectionView,
    CreateMailboxRequest,
    MailboxList,
    MailboxView,
    SyncRequest,
    SyncResultView,
    UpdateMailboxRequest,
)
from email_agent.models.mail import MailPeriod
from email_agent.services.connections_service import ConnectionInput
from email_agent.services.mailboxes_service import MailboxInput, MailboxPatch

ERRORS: dict[int | str, dict[str, type[ErrorBody]]] = {
    code: {"model": ErrorBody} for code in (400, 404, 409, 502, 503)
}

router = APIRouter(prefix="/api/mailboxes", tags=["mailboxes"], responses=ERRORS)


@router.get("", summary="Your mailboxes")
async def list_mailboxes(container: ContainerDep, owner: OwnerDep) -> MailboxList:
    await container.connections.ensure_server_account(owner)
    rows = await container.mailboxes.list_all(owner)
    connections = {row.mailbox_id: row for row in await container.connections.list_for_owner(owner)}
    return MailboxList(mailboxes=[to_mailbox_view(row, connections.get(row.id)) for row in rows])


@router.post("", status_code=status.HTTP_201_CREATED, summary="Create a mailbox")
async def create_mailbox(
    body: CreateMailboxRequest, container: ContainerDep, owner: OwnerDep
) -> MailboxView:
    data = MailboxInput(body.name)
    return to_mailbox_view(await container.mailboxes.create(owner, data))


@router.patch("/{mailbox_id}", summary="Rename, hide or show a mailbox")
async def update_mailbox(
    mailbox_id: UUID, body: UpdateMailboxRequest, container: ContainerDep, owner: OwnerDep
) -> MailboxView:
    patch = MailboxPatch(name=body.name, enabled=body.enabled)
    updated = await container.mailboxes.update(owner, mailbox_id, patch)
    connections = {row.mailbox_id: row for row in await container.connections.list_for_owner(owner)}
    return to_mailbox_view(updated, connections.get(mailbox_id))


@router.delete("/{mailbox_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a mailbox")
async def delete_mailbox(mailbox_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.mailboxes.delete(owner, mailbox_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/{mailbox_id}/connection", summary="Connect a mailbox to an IMAP account")
async def save_connection(
    mailbox_id: UUID, body: ConnectionRequest, container: ContainerDep, owner: OwnerDep
) -> ConnectionView:
    data = ConnectionInput(
        body.provider,
        body.host,
        body.port,
        body.username,
        body.password,
        body.folder,
        body.drafts_folder,
    )
    return to_connection_view(await container.connections.save(owner, mailbox_id, data))


@router.put(
    "/{mailbox_id}/connection/server-account",
    summary="Connect a mailbox to the Gmail account set in the server settings",
)
async def save_server_connection(
    mailbox_id: UUID, container: ContainerDep, owner: OwnerDep
) -> ConnectionView:
    return to_connection_view(await container.connections.save_server_account(owner, mailbox_id))


@router.delete(
    "/{mailbox_id}/connection",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Disconnect a mailbox and forget its password",
)
async def delete_connection(mailbox_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.connections.remove(owner, mailbox_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{mailbox_id}/connection/test",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Check that the saved login works",
)
async def test_connection(mailbox_id: UUID, container: ContainerDep, owner: OwnerDep) -> Response:
    await container.connections.test(owner, mailbox_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{mailbox_id}/sync", summary="Fetch emails from the connected account, optionally for a period"
)
async def sync_mailbox(
    mailbox_id: UUID,
    container: ContainerDep,
    owner: OwnerDep,
    body: SyncRequest | None = None,
) -> SyncResultView:
    period = MailPeriod(body.since, body.until) if body else None
    result = await container.connections.sync(owner, mailbox_id, period)
    return SyncResultView(fetched=result.fetched, limit_reached=result.limit_reached)
