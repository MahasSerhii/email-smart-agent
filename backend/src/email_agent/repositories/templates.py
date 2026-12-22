from uuid import UUID

from email_agent.constants.enums import TemplateKind
from email_agent.database import Database
from email_agent.models.templates import TemplateLinks, TemplateRow
from email_agent.models.usage import TotalRow

COLUMNS = "id, owner_id, kind, name, content, enabled, is_default, triggers, source_ids, tone_id, label_id, reply_text, reply_text_enabled"


class TemplatesRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def list_for_owner(self, owner_id: UUID, kind: TemplateKind | None) -> list[TemplateRow]:
        return await self._db.fetch(
            TemplateRow,
            f"""SELECT {COLUMNS} FROM reply_templates
                WHERE owner_id = %s AND (%s::text IS NULL OR kind = %s::text)
                ORDER BY kind, created_at, id""",
            (owner_id, kind, kind),
        )

    async def find_owned(self, template_id: UUID, owner_id: UUID) -> TemplateRow | None:
        return await self._db.fetch_one(
            TemplateRow,
            f"SELECT {COLUMNS} FROM reply_templates WHERE id = %s AND owner_id = %s",
            (template_id, owner_id),
        )

    async def first_enabled(self, owner_id: UUID, kind: TemplateKind) -> TemplateRow | None:
        return await self._db.fetch_one(
            TemplateRow,
            f"""SELECT {COLUMNS} FROM reply_templates
                WHERE owner_id = %s AND kind = %s AND enabled
                ORDER BY created_at, id LIMIT 1""",
            (owner_id, kind),
        )

    async def default_enabled(self, owner_id: UUID, kind: TemplateKind) -> TemplateRow | None:
        return await self._db.fetch_one(
            TemplateRow,
            f"""SELECT {COLUMNS} FROM reply_templates
                WHERE owner_id = %s AND kind = %s AND enabled AND is_default
                LIMIT 1""",
            (owner_id, kind),
        )

    async def set_default(
        self, template_id: UUID, owner_id: UUID, kind: TemplateKind, value: bool
    ) -> None:
        await self._db.execute(
            "UPDATE reply_templates SET is_default = FALSE WHERE owner_id = %s AND kind = %s",
            (owner_id, kind),
        )
        if value:
            await self._db.execute(
                "UPDATE reply_templates SET is_default = TRUE WHERE id = %s AND owner_id = %s",
                (template_id, owner_id),
            )

    async def count(self, owner_id: UUID, kind: TemplateKind) -> int:
        row = await self._db.fetch_one(
            TotalRow,
            "SELECT COUNT(*)::float AS total FROM reply_templates WHERE owner_id = %s AND kind = %s",
            (owner_id, kind),
        )
        return int(row.total) if row else 0

    async def insert(
        self,
        owner_id: UUID,
        kind: TemplateKind,
        name: str,
        content: str,
        links: TemplateLinks | None = None,
    ) -> TemplateRow:
        links = links or TemplateLinks()
        row = await self._db.fetch_one(
            TemplateRow,
            f"""INSERT INTO reply_templates
                (owner_id, kind, name, content, triggers, source_ids, tone_id, label_id,
                 reply_text, reply_text_enabled)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING {COLUMNS}""",
            (
                owner_id,
                kind,
                name,
                content,
                links.triggers,
                links.source_ids,
                links.tone_id,
                links.label_id,
                links.reply_text,
                links.reply_text_enabled,
            ),
        )
        if row is None:
            message = "Template insert returned no row"
            raise RuntimeError(message)
        return row

    async def update(
        self,
        template_id: UUID,
        owner_id: UUID,
        name: str,
        content: str,
        enabled: bool,
        links: TemplateLinks,
    ) -> TemplateRow | None:
        return await self._db.fetch_one(
            TemplateRow,
            f"""UPDATE reply_templates
                SET name = %s, content = %s, enabled = %s,
                    triggers = %s, source_ids = %s, tone_id = %s, label_id = %s,
                    reply_text = %s, reply_text_enabled = %s
                WHERE id = %s AND owner_id = %s RETURNING {COLUMNS}""",
            (
                name,
                content,
                enabled,
                links.triggers,
                links.source_ids,
                links.tone_id,
                links.label_id,
                links.reply_text,
                links.reply_text_enabled,
                template_id,
                owner_id,
            ),
        )

    async def list_instructions_with_triggers(self, owner_id: UUID) -> list[TemplateRow]:
        return await self._db.fetch(
            TemplateRow,
            f"""SELECT {COLUMNS} FROM reply_templates
                WHERE owner_id = %s AND kind = %s AND enabled AND cardinality(triggers) > 0
                ORDER BY created_at, id""",
            (owner_id, TemplateKind.INSTRUCTION),
        )

    async def delete(self, template_id: UUID, owner_id: UUID) -> bool:
        deleted = await self._db.execute(
            "DELETE FROM reply_templates WHERE id = %s AND owner_id = %s", (template_id, owner_id)
        )
        return deleted > 0

    async def claim_seed(self, owner_id: UUID) -> bool:
        inserted = await self._db.execute(
            "INSERT INTO seeded_owners (owner_id) VALUES (%s) ON CONFLICT DO NOTHING", (owner_id,)
        )
        return inserted > 0
