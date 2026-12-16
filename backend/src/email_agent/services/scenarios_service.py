import json
import logging
from dataclasses import dataclass
from uuid import UUID

from email_agent.config import Settings
from email_agent.constants.enums import (
    EmailCategory,
    HttpMethod,
    ScenarioKind,
    Urgency,
)
from email_agent.constants.limits import (
    API_RESPONSE_MAX_BYTES,
    MAX_SCENARIOS,
    SAMPLE_SENDER,
    SAMPLE_SUBJECT,
)
from email_agent.exceptions import AppException, FieldError, ValidationFailedError
from email_agent.integration_exceptions import (
    MailNotConfiguredError,
    ScenarioLimitReachedError,
    ScenarioNotFoundError,
    ScenarioNotTestableError,
)
from email_agent.models.agent import Classification
from email_agent.models.domain import EmailRow
from email_agent.models.json_types import JsonObject
from email_agent.models.scenario_row import ScenarioRow
from email_agent.repositories.emails import EmailsRepository
from email_agent.repositories.scenarios import ScenariosRepository
from email_agent.services.api_caller import ApiCaller
from email_agent.services.mailboxes_service import MailboxesService
from email_agent.utils.scenario_match import MatchContext, matches
from email_agent.utils.secret_box import SecretBox, is_valid_key
from email_agent.utils.url_template import fill_url, is_valid_url

logger = logging.getLogger(__name__)

URL_FIELD = "url"
AUTH_HEADER_FIELD = "authHeader"


@dataclass(frozen=True)
class ScenarioInput:
    name: str
    kind: ScenarioKind
    enabled: bool
    url: str
    auth_header: str | None
    auth_secret: str | None
    categories: list[EmailCategory]
    urgencies: list[Urgency]
    languages: list[str]
    mailbox_id: UUID | None
    keyword: str


@dataclass(frozen=True)
class CallOutcome:
    scenario: ScenarioRow
    ok: bool
    status: int | None
    text: str


class ScenariosService:
    def __init__(
        self,
        scenarios: ScenariosRepository,
        mailboxes: MailboxesService,
        emails: EmailsRepository,
        caller: ApiCaller,
        settings: Settings,
    ) -> None:
        self._scenarios = scenarios
        self._mailboxes = mailboxes
        self._emails = emails
        self._caller = caller
        self._settings = settings

    async def list_all(self, owner_id: UUID) -> list[ScenarioRow]:
        return await self._scenarios.list_for_owner(owner_id)

    async def create(self, owner_id: UUID, data: ScenarioInput) -> ScenarioRow:
        if await self._scenarios.count(owner_id) >= MAX_SCENARIOS:
            raise ScenarioLimitReachedError(MAX_SCENARIOS)
        row = await self._build(owner_id, None, data)
        return await self._scenarios.insert(row)

    async def update(self, owner_id: UUID, scenario_id: UUID, data: ScenarioInput) -> ScenarioRow:
        current = await self._find(owner_id, scenario_id)
        saved = await self._scenarios.update(await self._build(owner_id, current, data))
        if saved is None:
            raise ScenarioNotFoundError(str(scenario_id))
        return saved

    async def delete(self, owner_id: UUID, scenario_id: UUID) -> None:
        if not await self._scenarios.delete(scenario_id, owner_id):
            raise ScenarioNotFoundError(str(scenario_id))

    async def test(self, owner_id: UUID, scenario_id: UUID) -> CallOutcome:
        scenario = await self._find(owner_id, scenario_id)
        if scenario.kind is not ScenarioKind.FETCH:
            raise ScenarioNotTestableError
        values = {"sender": SAMPLE_SENDER, "subject": SAMPLE_SUBJECT, "email_id": str(scenario_id)}
        return await self._fetch(scenario, values)

    async def run_fetches(
        self, owner_id: UUID, email: EmailRow, classification: Classification
    ) -> list[CallOutcome]:
        chosen = await self._matching(owner_id, email, ScenarioKind.FETCH, classification)
        values = {"sender": email.sender, "subject": email.subject, "email_id": str(email.id)}
        return [await self._fetch(scenario, values) for scenario in chosen]

    async def run_sends(
        self, owner_id: UUID, email_id: UUID, subject: str, reply: str
    ) -> list[CallOutcome]:
        email = await self._emails.find_owned(email_id, owner_id)
        if email is None:
            return []
        chosen = await self._matching(owner_id, email, ScenarioKind.SEND, None)
        payload: JsonObject = {
            "emailId": str(email.id),
            "from": email.sender,
            "subject": email.subject,
            "category": email.category,
            "urgency": email.urgency,
            "language": email.language,
            "replySubject": subject,
            "reply": reply,
        }
        return [await self._send(scenario, payload) for scenario in chosen]

    async def _matching(
        self,
        owner_id: UUID,
        email: EmailRow,
        kind: ScenarioKind,
        classification: Classification | None,
    ) -> list[ScenarioRow]:
        context = MatchContext(
            classification.category if classification else email.category,
            classification.urgency if classification else email.urgency,
            classification.language if classification else email.language,
            email.mailbox_id,
            f"{email.subject}\n{email.body}",
        )
        rows = await self._scenarios.list_for_owner(owner_id)
        return [row for row in rows if row.kind is kind and matches(row, context)]

    async def _fetch(self, scenario: ScenarioRow, values: dict[str, str]) -> CallOutcome:
        return await self._call(scenario, HttpMethod.GET, fill_url(scenario.url, values), None)

    async def _send(self, scenario: ScenarioRow, payload: JsonObject) -> CallOutcome:
        return await self._call(scenario, HttpMethod.POST, scenario.url, payload)

    async def _call(
        self, scenario: ScenarioRow, method: HttpMethod, url: str, body: JsonObject | None
    ) -> CallOutcome:
        try:
            response = await self._caller.call(method, url, self._headers(scenario), body)
        except AppException as error:
            logger.warning("scenario_failed scenario=%s code=%s", scenario.id, error.code)
            return CallOutcome(scenario, False, None, str(error.code))
        logger.info("scenario_called scenario=%s status=%s", scenario.id, response.status)
        return CallOutcome(scenario, response.ok, response.status, _compact(response.text))

    def _headers(self, scenario: ScenarioRow) -> dict[str, str]:
        headers = {"Accept": "application/json"}
        if scenario.auth_header and scenario.auth_secret_enc:
            secret = self._box().decrypt(scenario.auth_secret_enc)
            if secret is not None:
                headers[scenario.auth_header] = secret
        return headers

    async def _find(self, owner_id: UUID, scenario_id: UUID) -> ScenarioRow:
        row = await self._scenarios.find_owned(scenario_id, owner_id)
        if row is None:
            raise ScenarioNotFoundError(str(scenario_id))
        return row

    def _box(self) -> SecretBox:
        key = self._settings.SECRETS_KEY
        if not key or not is_valid_key(key):
            raise MailNotConfiguredError
        return SecretBox(key)

    async def _build(
        self, owner_id: UUID, current: ScenarioRow | None, data: ScenarioInput
    ) -> ScenarioRow:
        if not is_valid_url(data.url):
            raise ValidationFailedError([FieldError(URL_FIELD, "Use an http or https address")])
        if data.auth_secret and not data.auth_header:
            raise ValidationFailedError(
                [FieldError(AUTH_HEADER_FIELD, "Name the header that carries the secret")]
            )
        if data.mailbox_id is not None:
            await self._mailboxes.find(owner_id, data.mailbox_id)
        secret_enc = self._secret(current, data)
        return ScenarioRow(
            id=current.id if current else UUID(int=0),
            owner_id=owner_id,
            name=data.name.strip(),
            kind=data.kind,
            enabled=data.enabled,
            url=data.url.strip(),
            auth_header=(data.auth_header or "").strip() or None,
            auth_secret_enc=secret_enc,
            categories=data.categories,
            urgencies=data.urgencies,
            languages=data.languages,
            mailbox_id=data.mailbox_id,
            keyword=data.keyword.strip(),
        )

    def _secret(self, current: ScenarioRow | None, data: ScenarioInput) -> str | None:
        if not data.auth_header:
            return None
        if data.auth_secret:
            return self._box().encrypt(data.auth_secret)
        return current.auth_secret_enc if current else None


def _compact(text: str) -> str:
    try:
        parsed = json.loads(text)
    except ValueError:
        return " ".join(text.split())[:API_RESPONSE_MAX_BYTES]
    return json.dumps(parsed, ensure_ascii=False, separators=(",", ":"))
