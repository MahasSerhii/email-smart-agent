from email_agent.constants.enums import Locale, SettingKey
from email_agent.models.agent import Classification
from email_agent.models.domain import EmailRow
from email_agent.models.screening import AgentPolicy, ScreeningRules
from email_agent.repositories.app_settings import AppSettingsRepository
from email_agent.utils.screening import clean_rules, screening_reason

POLICY_HEADER = (
    "Owner's reply policy. Follow it strictly. If the email is outside the policy, "
    "call escalate_to_human. Answer only with facts from tool results and sources; "
    "if a fact is missing, do not guess."
)


class PolicyService:
    def __init__(self, repo: AppSettingsRepository) -> None:
        self._repo = repo

    async def current(self) -> AgentPolicy:
        raw = await self._repo.get(SettingKey.AGENT_POLICY)
        return AgentPolicy.model_validate_json(raw) if raw else AgentPolicy()

    async def update(
        self,
        prompt: str,
        reply_language: Locale | None,
        rules: ScreeningRules,
        sign_off: str = "",
        strict_facts: bool = True,
    ) -> AgentPolicy:
        policy = AgentPolicy(
            prompt=prompt.strip(),
            reply_language=reply_language,
            rules=clean_rules(rules),
            sign_off=sign_off.strip(),
            strict_facts=strict_facts,
        )
        await self._repo.put(SettingKey.AGENT_POLICY, policy.model_dump_json())
        return policy

    async def localized(self, classification: Classification) -> Classification:
        language = (await self.current()).reply_language
        if language is None:
            return classification
        return classification.model_copy(update={"language": language.value})

    async def prompt(self) -> str:
        text = (await self.current()).prompt
        return f"{POLICY_HEADER}\n{text}" if text else ""

    async def ignore_reason(self, email: EmailRow) -> str | None:
        rules = (await self.current()).rules
        return screening_reason(rules, email.sender, email.subject, email.body)
