from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID

from email_agent.constants.enums import LabelColor, PriorityRuleKind
from email_agent.constants.limits import MAX_PRIORITY_LEVELS, MAX_PRIORITY_RULES
from email_agent.models.domain import EmailRow
from email_agent.models.priority import (
    PriorityFacts,
    PriorityLevelRow,
    PriorityResult,
    PriorityRuleRow,
)
from email_agent.priority_exceptions import (
    PriorityLevelNotFoundError,
    PriorityLimitReachedError,
    PriorityRuleNotFoundError,
)
from email_agent.repositories.priority import PriorityRepository
from email_agent.utils.priority import evaluate_priority

SECONDS_PER_HOUR = 3600
SEED_RULES: list[tuple[PriorityRuleKind, str, int, list[str]]] = [
    (PriorityRuleKind.NEW_EMAIL, "New email", 10, []),
    (
        PriorityRuleKind.KEYWORDS,
        "Urgent words",
        30,
        ["urgent", "asap", "immediately", "deadline", "complaint", "refund"],
    ),
    (
        PriorityRuleKind.KEYWORDS,
        "Unhappy customer words",
        30,
        [
            "unacceptable",
            "disappointed",
            "damaged",
            "broken",
            "terrible",
            "angry",
            "defekt",
            "beschädigt",
            "inakzeptabel",
            "poškozen",
            "nepřijatelné",
            "пошкоджен",
            "неприйнятн",
        ],
    ),
    (PriorityRuleKind.FIRST_FROM_SENDER_TODAY, "First email from this sender today", 5, []),
    (PriorityRuleKind.REPEAT_FROM_SENDER_TODAY, "Another email from this sender today", 20, []),
    (PriorityRuleKind.HAS_ATTACHMENT, "Has an attachment", 5, []),
    (
        PriorityRuleKind.KEYWORDS,
        "Payment problem words",
        15,
        ["charged", "chargeback", "payment", "invoice", "paid twice", "double charge"],
    ),
]
SEED_LEVELS: list[tuple[str, LabelColor, int]] = [
    ("Low", LabelColor.SLATE, 0),
    ("Normal", LabelColor.BLUE, 10),
    ("Medium", LabelColor.AMBER, 20),
    ("High", LabelColor.ORANGE, 40),
    ("Critical", LabelColor.RED, 60),
]


@dataclass(frozen=True)
class RuleInput:
    kind: PriorityRuleKind
    name: str
    score: int
    keywords: list[str]
    enabled: bool = True


@dataclass(frozen=True)
class RulePatch:
    kind: PriorityRuleKind | None = None
    name: str | None = None
    score: int | None = None
    keywords: list[str] | None = None
    enabled: bool | None = None


@dataclass(frozen=True)
class LevelPatch:
    name: str | None = None
    color: LabelColor | None = None
    min_score: int | None = None


@dataclass(frozen=True)
class PrioritySettings:
    rules: list[PriorityRuleRow]
    levels: list[PriorityLevelRow]


def clean_keywords(words: list[str]) -> list[str]:
    cleaned = (word.strip() for word in words)
    return list(dict.fromkeys(word for word in cleaned if word))


class PriorityService:
    def __init__(self, repo: PriorityRepository) -> None:
        self._repo = repo

    async def ensure_seeded(self, owner_id: UUID) -> None:
        if not await self._repo.claim_seed(owner_id):
            return
        for kind, name, score, keywords in SEED_RULES:
            await self._repo.insert_rule(owner_id, kind, name, score, keywords, True)
        for name, color, min_score in SEED_LEVELS:
            await self._repo.insert_level(owner_id, name, color, min_score)

    async def settings(self, owner_id: UUID) -> PrioritySettings:
        await self.ensure_seeded(owner_id)
        return PrioritySettings(
            await self._repo.list_rules(owner_id), await self._repo.list_levels(owner_id)
        )

    async def create_rule(self, owner_id: UUID, data: RuleInput) -> PriorityRuleRow:
        await self.ensure_seeded(owner_id)
        if await self._repo.count_rules(owner_id) >= MAX_PRIORITY_RULES:
            raise PriorityLimitReachedError(MAX_PRIORITY_RULES)
        return await self._repo.insert_rule(
            owner_id,
            data.kind,
            data.name.strip(),
            data.score,
            clean_keywords(data.keywords),
            data.enabled,
        )

    async def update_rule(self, owner_id: UUID, rule_id: UUID, patch: RulePatch) -> PriorityRuleRow:
        current = await self._repo.find_rule(rule_id, owner_id)
        if current is None:
            raise PriorityRuleNotFoundError(str(rule_id))
        merged = current.model_copy(
            update={
                "kind": patch.kind or current.kind,
                "name": current.name if patch.name is None else patch.name.strip(),
                "score": current.score if patch.score is None else patch.score,
                "keywords": current.keywords
                if patch.keywords is None
                else clean_keywords(patch.keywords),
                "enabled": current.enabled if patch.enabled is None else patch.enabled,
            }
        )
        saved = await self._repo.update_rule(merged)
        if saved is None:
            raise PriorityRuleNotFoundError(str(rule_id))
        return saved

    async def delete_rule(self, owner_id: UUID, rule_id: UUID) -> None:
        if not await self._repo.delete_rule(rule_id, owner_id):
            raise PriorityRuleNotFoundError(str(rule_id))

    async def create_level(
        self, owner_id: UUID, name: str, color: LabelColor, min_score: int
    ) -> PriorityLevelRow:
        await self.ensure_seeded(owner_id)
        if await self._repo.count_levels(owner_id) >= MAX_PRIORITY_LEVELS:
            raise PriorityLimitReachedError(MAX_PRIORITY_LEVELS)
        return await self._repo.insert_level(owner_id, name.strip(), color, min_score)

    async def update_level(
        self, owner_id: UUID, level_id: UUID, patch: LevelPatch
    ) -> PriorityLevelRow:
        current = await self._repo.find_level(level_id, owner_id)
        if current is None:
            raise PriorityLevelNotFoundError(str(level_id))
        merged = current.model_copy(
            update={
                "name": current.name if patch.name is None else patch.name.strip(),
                "color": patch.color or current.color,
                "min_score": current.min_score if patch.min_score is None else patch.min_score,
            }
        )
        saved = await self._repo.update_level(merged)
        if saved is None:
            raise PriorityLevelNotFoundError(str(level_id))
        return saved

    async def delete_level(self, owner_id: UUID, level_id: UUID) -> None:
        if not await self._repo.delete_level(level_id, owner_id):
            raise PriorityLevelNotFoundError(str(level_id))

    async def evaluate(self, owner_id: UUID, email: EmailRow) -> PriorityResult:
        settings = await self.settings(owner_id)
        age = (datetime.now(UTC) - email.received_at).total_seconds() / SECONDS_PER_HOUR
        facts = PriorityFacts(
            text=f"{email.subject}\n{email.body}".lower(),
            age_hours=max(0.0, age),
            sender_rank_today=await self._repo.sender_rank_today(
                owner_id, email.sender, email.received_at
            ),
            has_attachment=email.attachment_count > 0,
        )
        return evaluate_priority(settings.rules, settings.levels, facts)
