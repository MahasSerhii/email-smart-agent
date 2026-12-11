from uuid import UUID

from email_agent.constants.limits import MAX_COMMENTS_PER_EMAIL
from email_agent.exceptions import CommentNotFoundError, EmailNotFoundError, TooManyCommentsError
from email_agent.models.domain import CommentRow
from email_agent.repositories.comments import CommentsRepository
from email_agent.repositories.emails import EmailsRepository


class CommentsService:
    def __init__(self, comments: CommentsRepository, emails: EmailsRepository) -> None:
        self._comments = comments
        self._emails = emails

    async def list_all(self, owner_id: UUID, email_id: UUID) -> list[CommentRow]:
        await self._require_email(owner_id, email_id)
        return await self._comments.list_for_email(email_id)

    async def add(self, owner_id: UUID, email_id: UUID, body: str) -> CommentRow:
        await self._require_email(owner_id, email_id)
        if await self._comments.count(email_id) >= MAX_COMMENTS_PER_EMAIL:
            raise TooManyCommentsError(MAX_COMMENTS_PER_EMAIL)
        return await self._comments.insert(email_id, owner_id, body.strip())

    async def edit(self, owner_id: UUID, comment_id: UUID, body: str) -> CommentRow:
        row = await self._comments.update(comment_id, owner_id, body.strip())
        if row is None:
            raise CommentNotFoundError(str(comment_id))
        return row

    async def delete(self, owner_id: UUID, comment_id: UUID) -> None:
        if not await self._comments.delete(comment_id, owner_id):
            raise CommentNotFoundError(str(comment_id))

    async def _require_email(self, owner_id: UUID, email_id: UUID) -> None:
        if await self._emails.find_owned(email_id, owner_id) is None:
            raise EmailNotFoundError(str(email_id))
