from uuid import UUID

from email_agent.constants.enums import MailProvider
from email_agent.database import Database
from email_agent.models.domain import ConnectionRow

COLUMNS = """mailbox_id, owner_id, provider, host, port, username, password_enc, folder,
             drafts_folder, uid_validity, last_uid, last_synced_at, last_error"""


class ConnectionsRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def list_for_owner(self, owner_id: UUID) -> list[ConnectionRow]:
        return await self._db.fetch(
            ConnectionRow,
            f"SELECT {COLUMNS} FROM mailbox_connections WHERE owner_id = %s",
            (owner_id,),
        )

    async def find(self, mailbox_id: UUID, owner_id: UUID) -> ConnectionRow | None:
        return await self._db.fetch_one(
            ConnectionRow,
            f"SELECT {COLUMNS} FROM mailbox_connections WHERE mailbox_id = %s AND owner_id = %s",
            (mailbox_id, owner_id),
        )

    async def upsert(
        self,
        mailbox_id: UUID,
        owner_id: UUID,
        provider: MailProvider,
        host: str,
        port: int,
        username: str,
        password_enc: str,
        folder: str,
        drafts_folder: str,
    ) -> ConnectionRow:
        row = await self._db.fetch_one(
            ConnectionRow,
            f"""INSERT INTO mailbox_connections
                  (mailbox_id, owner_id, provider, host, port, username, password_enc, folder,
                   drafts_folder)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (mailbox_id) DO UPDATE SET
                  provider = EXCLUDED.provider, host = EXCLUDED.host, port = EXCLUDED.port,
                  username = EXCLUDED.username, password_enc = EXCLUDED.password_enc,
                  folder = EXCLUDED.folder, drafts_folder = EXCLUDED.drafts_folder,
                  uid_validity = NULL, last_uid = 0, last_error = NULL
                RETURNING {COLUMNS}""",
            (
                mailbox_id,
                owner_id,
                provider,
                host,
                port,
                username,
                password_enc,
                folder,
                drafts_folder,
            ),
        )
        if row is None:
            message = "Connection upsert returned no row"
            raise RuntimeError(message)
        return row

    async def record_sync(
        self, mailbox_id: UUID, uid_validity: int | None, last_uid: int, error: str | None
    ) -> None:
        await self._db.execute(
            """UPDATE mailbox_connections
               SET uid_validity = COALESCE(%s::bigint, uid_validity), last_uid = %s,
                   last_synced_at = now(), last_error = %s
               WHERE mailbox_id = %s""",
            (uid_validity, last_uid, error, mailbox_id),
        )

    async def delete(self, mailbox_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM mailbox_connections WHERE mailbox_id = %s AND owner_id = %s",
            (mailbox_id, owner_id),
        )
        return deleted > 0
