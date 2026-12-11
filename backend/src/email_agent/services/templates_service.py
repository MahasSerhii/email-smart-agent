from dataclasses import dataclass
from uuid import UUID

from email_agent.constants.enums import TemplateKind, TonePreset
from email_agent.constants.limits import (
    INSTRUCTION_MAX_LENGTH,
    MAX_TEMPLATES_PER_KIND,
    TONE_GUIDE_MAX_LENGTH,
)
from email_agent.constants.prompts import TONE_GUIDE
from email_agent.exceptions import (
    FieldError,
    TemplateDisabledError,
    TemplateLimitReachedError,
    TemplateNotFoundError,
    ValidationFailedError,
)
from email_agent.models.domain import TemplateRow
from email_agent.repositories.templates import TemplatesRepository

SEED_TONES: list[tuple[str, str]] = [
    ("Friendly", TONE_GUIDE[TonePreset.FRIENDLY]),
    ("Formal", TONE_GUIDE[TonePreset.FORMAL]),
    ("Concise", TONE_GUIDE[TonePreset.CONCISE]),
]
SEED_INSTRUCTIONS: list[tuple[str, str]] = [
    ("Offer a call", "Offer a short call and suggest two time slots."),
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


class TemplatesService:
    def __init__(self, templates: TemplatesRepository) -> None:
        self._templates = templates

    async def ensure_seeded(self, owner_id: UUID) -> None:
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
        self, owner_id: UUID, kind: TemplateKind, name: str, content: str
    ) -> TemplateRow:
        await self.ensure_seeded(owner_id)
        self._check_content(kind, content)
        if await self._templates.count(owner_id, kind) >= MAX_TEMPLATES_PER_KIND:
            raise TemplateLimitReachedError(MAX_TEMPLATES_PER_KIND)
        return await self._templates.insert(owner_id, kind, name.strip(), content.strip())

    async def update(self, owner_id: UUID, template_id: UUID, patch: TemplatePatch) -> TemplateRow:
        current = await self.find(owner_id, template_id)
        content = current.content if patch.content is None else patch.content.strip()
        self._check_content(current.kind, content)
        updated = await self._templates.update(
            template_id,
            owner_id,
            current.name if patch.name is None else patch.name.strip(),
            content,
            current.enabled if patch.enabled is None else patch.enabled,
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

    @staticmethod
    def _check_content(kind: TemplateKind, content: str) -> None:
        limit = CONTENT_LIMITS[kind]
        if not content.strip() or len(content) > limit:
            raise ValidationFailedError(
                [FieldError("content", f"Content must be 1 to {limit} characters")]
            )
