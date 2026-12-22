from pathlib import PurePath
from uuid import UUID

from email_agent.constants.enums import AttachmentKind, SourceKind
from email_agent.constants.limits import (
    ATTACHMENT_TEXT_MAX_CHARS,
    MAX_DATA_SOURCES,
    SOURCE_NAME_MAX_LENGTH,
)
from email_agent.models.sources import SourceDetailRow, SourceRow
from email_agent.models.upload import Upload
from email_agent.repositories.sources import SourcesRepository
from email_agent.services.attachments_service import AttachmentsService, PreparedAttachment
from email_agent.services.page_reader import PageReader
from email_agent.source_exceptions import (
    SourceNotFoundError,
    SourcePageUnreadableError,
    TooManySourcesError,
)
from email_agent.utils.attachment_text import SPREADSHEET_TYPES

HTML_CONTENT_TYPE = "text/html"


class SourcesService:
    def __init__(
        self, repository: SourcesRepository, attachments: AttachmentsService, pages: PageReader
    ) -> None:
        self._repository = repository
        self._attachments = attachments
        self._pages = pages

    async def list_all(self, owner_id: UUID) -> list[SourceRow]:
        return await self._repository.list_for_owner(owner_id)

    async def add(self, owner_id: UUID, uploads: list[Upload]) -> list[SourceRow]:
        if await self._repository.count(owner_id) + len(uploads) > MAX_DATA_SOURCES:
            raise TooManySourcesError(MAX_DATA_SOURCES)
        prepared = await self._attachments.prepare(uploads)
        return [await self._store(owner_id, item) for item in prepared]

    async def add_page(self, owner_id: UUID, url: str) -> SourceRow:
        if await self._repository.count(owner_id) + 1 > MAX_DATA_SOURCES:
            raise TooManySourcesError(MAX_DATA_SOURCES)
        page = await self._pages.read_site(url.strip(), ATTACHMENT_TEXT_MAX_CHARS)
        if not page.ok:
            raise SourcePageUnreadableError(page.host, page.text)
        return await self._repository.insert(
            owner_id,
            (page.title or page.host)[:SOURCE_NAME_MAX_LENGTH],
            url.strip(),
            HTML_CONTENT_TYPE,
            SourceKind.WEBPAGE,
            len(page.text.encode()),
            page.text,
        )

    async def set_enabled(self, owner_id: UUID, source_id: UUID, enabled: bool) -> SourceRow:
        row = await self._repository.set_enabled(source_id, owner_id, enabled)
        if row is None:
            raise SourceNotFoundError(str(source_id))
        return row

    async def detail(self, owner_id: UUID, source_id: UUID) -> SourceDetailRow:
        row = await self._repository.get_detail(source_id, owner_id)
        if row is None:
            raise SourceNotFoundError(str(source_id))
        return row

    async def edit(self, owner_id: UUID, source_id: UUID, name: str, text: str) -> SourceDetailRow:
        row = await self._repository.update(source_id, owner_id, name.strip(), text.strip())
        if row is None:
            raise SourceNotFoundError(str(source_id))
        return row

    async def remove(self, owner_id: UUID, source_id: UUID) -> None:
        if not await self._repository.delete(source_id, owner_id):
            raise SourceNotFoundError(str(source_id))

    async def _store(self, owner_id: UUID, item: PreparedAttachment) -> SourceRow:
        name = PurePath(item.filename).stem[:SOURCE_NAME_MAX_LENGTH] or item.filename
        return await self._repository.insert(
            owner_id,
            name,
            item.filename,
            item.content_type,
            _kind_of(item),
            item.size_bytes,
            item.text,
        )


def _kind_of(item: PreparedAttachment) -> SourceKind:
    if item.kind is AttachmentKind.IMAGE:
        return SourceKind.IMAGE
    if item.content_type in SPREADSHEET_TYPES:
        return SourceKind.SPREADSHEET
    return SourceKind.DOCUMENT
