from datetime import UTC, datetime
from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.enums import EmailSource
from email_agent.models.upload import Upload
from email_agent.services.emails_service import EmailsService, RunOptions
from email_agent.services.sources_service import SourcesService
from email_agent.utils.demo_pack import DemoFile, load_demo_pack, render_demo_text


def _upload(item: DemoFile, now: datetime) -> Upload:
    async def read() -> bytes:
        return render_demo_text(item.text, now).encode()

    return Upload(item.name, read)


class DemoService:
    def __init__(self, emails: EmailsService, sources: SourcesService, settings: Settings) -> None:
        self._emails = emails
        self._sources = sources
        self._settings = settings

    async def load(self, owner_id: UUID, options: RunOptions) -> list[UUID]:
        now = datetime.now(UTC)
        pack = load_demo_pack(self._settings.DEMO_DIR)
        known = {row.filename for row in await self._sources.list_all(owner_id)}
        fresh = [item for item in pack.data if item.name not in known]
        if fresh:
            await self._sources.add(owner_id, [_upload(item, now) for item in fresh])
        return [
            await self._emails.submit(
                owner_id, render_demo_text(raw, now), EmailSource.DEMO, options
            )
            for raw in pack.emails
        ]
