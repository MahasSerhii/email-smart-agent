import asyncio
from dataclasses import dataclass
from uuid import UUID

from email_agent.constants.enums import TemplateKind, TonePreset
from email_agent.constants.limits import (
    INSTRUCTION_MAX_LENGTH,
    MAX_TEMPLATES_PER_KIND,
    MAX_TRIGGERS,
    TONE_GUIDE_MAX_LENGTH,
)
from email_agent.constants.prompts import TONE_GUIDE
from email_agent.exceptions import (
    FieldError,
    LabelNotFoundError,
    TemplateDisabledError,
    TemplateLimitReachedError,
    TemplateNotFoundError,
    ValidationFailedError,
)
from email_agent.models.templates import TemplateLinks, TemplateRow
from email_agent.repositories.labels import LabelsRepository
from email_agent.repositories.sources import SourcesRepository
from email_agent.repositories.templates import TemplatesRepository
from email_agent.utils.template_refs import clean_triggers, matches_triggers, resolve_references

SEED_TONES: list[tuple[str, str]] = [
    ("Friendly", TONE_GUIDE[TonePreset.FRIENDLY]),
    ("Formal", TONE_GUIDE[TonePreset.FORMAL]),
    ("Concise", TONE_GUIDE[TonePreset.CONCISE]),
]
OFFER_CALL_TEXT = (
    "Offer a short call and ask which times suit the customer. Never name specific dates or times."
)
SEED_INSTRUCTIONS: list[tuple[str, str]] = [
    ("Offer a call", OFFER_CALL_TEXT),
    ("Ask for the order number", "Ask for the order number if the email does not contain one."),
]
CONTENT_LIMITS: dict[TemplateKind, int] = {
    TemplateKind.TONE: TONE_GUIDE_MAX_LENGTH,
    TemplateKind.INSTRUCTION: INSTRUCTION_MAX_LENGTH,
}


@dataclass(frozen=True)
class TemplatePatch:
    name: str | None = None
    content: str | None = None
    enabled: bool | None = None
    triggers: list[str] | None = None
    label_id: UUID | None = None
    label_set: bool = False
    reply_text: str | None = None
    reply_text_enabled: bool | None = None


class TemplatesService:
    def __init__(
        self,
        templates: TemplatesRepository,
        sources: SourcesRepository,
        labels: LabelsRepository,
    ) -> None:
        self._templates = templates
        self._sources = sources
        self._labels = labels
        self._seed_lock = asyncio.Lock()

    async def ensure_seeded(self, owner_id: UUID) -> None:
        async with self._seed_lock:
            if not await self._templates.claim_seed(owner_id):
                return
            for name, content in SEED_TONES:
                await self._templates.insert(owner_id, TemplateKind.TONE, name, content)
            for name, content in SEED_INSTRUCTIONS:
                await self._templates.insert(owner_id, TemplateKind.INSTRUCTION, name, content)

    async def list_all(self, owner_id: UUID, kind: TemplateKind | None) -> list[TemplateRow]:
        await self.ensure_seeded(owner_id)
        return await self._templates.list_for_owner(owner_id, kind)

    async def create(
        self,
        owner_id: UUID,
        kind: TemplateKind,
        name: str,
        content: str,
        triggers: list[str] | None = None,
        label_id: UUID | None = None,
        reply_text: str = "",
        reply_text_enabled: bool = False,
    ) -> TemplateRow:
        await self.ensure_seeded(owner_id)
        self._check_content(kind, content)
        if await self._templates.count(owner_id, kind) >= MAX_TEMPLATES_PER_KIND:
            raise TemplateLimitReachedError(MAX_TEMPLATES_PER_KIND)
        links = await self._links(
            owner_id,
            kind,
            content.strip(),
            triggers or [],
            label_id,
            (reply_text.strip(), reply_text_enabled),
        )
        return await self._templates.insert(owner_id, kind, name.strip(), content.strip(), links)

    async def update(self, owner_id: UUID, template_id: UUID, patch: TemplatePatch) -> TemplateRow:
        current = await self.find(owner_id, template_id)
        content = current.content if patch.content is None else patch.content.strip()
        self._check_content(current.kind, content)
        links = await self._links(
            owner_id,
            current.kind,
            content,
            current.triggers if patch.triggers is None else patch.triggers,
            patch.label_id if patch.label_set else current.label_id,
            (
                current.reply_text if patch.reply_text is None else patch.reply_text.strip(),
                current.reply_text_enabled
                if patch.reply_text_enabled is None
                else patch.reply_text_enabled,
            ),
        )
        updated = await self._templates.update(
            template_id,
            owner_id,
            current.name if patch.name is None else patch.name.strip(),
            content,
            current.enabled if patch.enabled is None else patch.enabled,
            links,
        )
        if updated is None:
            raise TemplateNotFoundError(str(template_id))
        return updated

    async def delete(self, owner_id: UUID, template_id: UUID) -> None:
        if not await self._templates.delete(template_id, owner_id):
            raise TemplateNotFoundError(str(template_id))

    async def find(self, owner_id: UUID, template_id: UUID) -> TemplateRow:
        template = await self._templates.find_owned(template_id, owner_id)
        if template is None:
            raise TemplateNotFoundError(str(template_id))
        return template

    async def find_usable(
        self, owner_id: UUID, template_id: UUID, kind: TemplateKind
    ) -> TemplateRow:
        template = await self.find(owner_id, template_id)
        if template.kind is not kind:
            raise TemplateNotFoundError(str(template_id))
        if not template.enabled:
            raise TemplateDisabledError(str(template_id))
        return template

    async def default_tone(self, owner_id: UUID) -> TemplateRow | None:
        await self.ensure_seeded(owner_id)
        chosen = await self._templates.default_enabled(owner_id, TemplateKind.TONE)
        return chosen or await self._templates.first_enabled(owner_id, TemplateKind.TONE)

    async def default_instruction(self, owner_id: UUID) -> TemplateRow | None:
        await self.ensure_seeded(owner_id)
        return await self._templates.default_enabled(owner_id, TemplateKind.INSTRUCTION)

    async def set_default(self, owner_id: UUID, template_id: UUID, value: bool) -> TemplateRow:
        current = await self.find(owner_id, template_id)
        if value and not current.enabled:
            raise TemplateDisabledError(str(template_id))
        await self._templates.set_default(template_id, owner_id, current.kind, value)
        return await self.find(owner_id, template_id)

    async def match_instruction(self, owner_id: UUID, text: str) -> TemplateRow | None:
        for template in await self._templates.list_instructions_with_triggers(owner_id):
            if matches_triggers(template.triggers, text):
                return template
        return None

    async def reference_text(self, owner_id: UUID, content: str) -> str:
        sources, tones = await self._names(owner_id)
        return resolve_references(content, sources, tones).text

    async def _names(self, owner_id: UUID) -> tuple[dict[str, UUID], dict[str, UUID]]:
        sources = {row.name: row.id for row in await self._sources.list_for_owner(owner_id)}
        tones = {
            row.name: row.id
            for row in await self._templates.list_for_owner(owner_id, TemplateKind.TONE)
        }
        return sources, tones

    async def _links(
        self,
        owner_id: UUID,
        kind: TemplateKind,
        content: str,
        triggers: list[str],
        label_id: UUID | None,
        reply: tuple[str, bool] = ("", False),
    ) -> TemplateLinks:
        cleaned = clean_triggers(triggers)[:MAX_TRIGGERS]
        if kind is not TemplateKind.INSTRUCTION:
            return TemplateLinks()
        sources, tones = await self._names(owner_id)
        found = resolve_references(content, sources, tones)
        if label_id is not None and await self._labels.count_owned(owner_id, [label_id]) != 1:
            raise LabelNotFoundError(str(label_id))
        return TemplateLinks(
            cleaned,
            found.source_ids,
            found.tone_id,
            label_id,
            reply[0],
            reply[1] and bool(reply[0]),
        )

    @staticmethod
    def _check_content(kind: TemplateKind, content: str) -> None:
        limit = CONTENT_LIMITS[kind]
        if not content.strip() or len(content) > limit:
            raise ValidationFailedError(
                [FieldError("content", f"Content must be 1 to {limit} characters")]
            )
