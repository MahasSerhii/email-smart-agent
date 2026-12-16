from uuid import UUID

from email_agent.constants.enums import LabelColor
from email_agent.constants.limits import MAX_LABELS
from email_agent.exceptions import LabelLimitReachedError, LabelNotFoundError
from email_agent.models.domain import LabelRow
from email_agent.repositories.labels import LabelsRepository


class LabelsService:
    def __init__(self, labels: LabelsRepository) -> None:
        self._labels = labels

    async def list_all(self, owner_id: UUID) -> list[LabelRow]:
        return await self._labels.list_for_owner(owner_id)

    async def create(
        self,
        owner_id: UUID,
        name: str,
        color: LabelColor,
        show_in_sidebar: bool = True,
        show_in_list: bool = True,
    ) -> LabelRow:
        if await self._labels.count(owner_id) >= MAX_LABELS:
            raise LabelLimitReachedError(MAX_LABELS)
        return await self._labels.insert(
            owner_id, name.strip(), color, show_in_sidebar, show_in_list
        )

    async def update(
        self,
        owner_id: UUID,
        label_id: UUID,
        name: str | None,
        color: LabelColor | None,
        show_in_sidebar: bool | None = None,
        show_in_list: bool | None = None,
    ) -> LabelRow:
        current = await self._labels.find_owned(label_id, owner_id)
        if current is None:
            raise LabelNotFoundError(str(label_id))
        saved = await self._labels.update(
            label_id,
            owner_id,
            current.name if name is None else name.strip(),
            current.color if color is None else color,
            current.show_in_sidebar if show_in_sidebar is None else show_in_sidebar,
            current.show_in_list if show_in_list is None else show_in_list,
        )
        if saved is None:
            raise LabelNotFoundError(str(label_id))
        return saved

    async def delete(self, owner_id: UUID, label_id: UUID) -> None:
        if not await self._labels.delete(label_id, owner_id):
            raise LabelNotFoundError(str(label_id))

    async def require_owned(self, owner_id: UUID, label_ids: list[UUID]) -> list[UUID]:
        unique = list(dict.fromkeys(label_ids))
        if unique and await self._labels.count_owned(owner_id, unique) != len(unique):
            raise LabelNotFoundError(", ".join(str(item) for item in unique))
        return unique
