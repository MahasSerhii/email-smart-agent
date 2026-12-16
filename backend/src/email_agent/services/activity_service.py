from dataclasses import dataclass
from uuid import UUID

from email_agent.models.activity import ActivityRow
from email_agent.repositories.activity import ActivityRepository


@dataclass(frozen=True)
class ActivityPage:
    items: list[ActivityRow]
    total: int


class ActivityService:
    def __init__(self, repo: ActivityRepository) -> None:
        self._repo = repo

    async def page(self, owner_id: UUID, page: int, page_size: int) -> ActivityPage:
        rows = await self._repo.page(owner_id, page_size, page * page_size)
        return ActivityPage(rows, rows[0].total if rows else 0)
