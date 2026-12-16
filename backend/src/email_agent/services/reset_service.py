from uuid import UUID

from email_agent.repositories.reset import ResetRepository


class ResetService:
    def __init__(self, repository: ResetRepository) -> None:
        self._repository = repository

    async def reset(self, owner_id: UUID) -> None:
        await self._repository.wipe(owner_id)
