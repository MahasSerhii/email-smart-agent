from email_agent.config import Settings
from email_agent.constants.enums import AuditAction, AuditActor, StepStatus, StepType
from email_agent.constants.limits import OBSERVATION_MAX_CHARS
from email_agent.models.agent import Classification, Observation
from email_agent.models.domain import EmailRow, RunRow
from email_agent.models.json_types import JsonObject
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.scenarios_service import CallOutcome, ScenariosService
from email_agent.utils.injection_detector import detect_injection
from email_agent.utils.pii_masker import mask_pii
from email_agent.utils.text_util import truncate

STEP_PREFIX = "API: "


def audit_payload(outcome: CallOutcome) -> JsonObject:
    return {
        "scenarioId": str(outcome.scenario.id),
        "name": outcome.scenario.name,
        "status": outcome.status,
    }


class ScenarioStep:
    def __init__(
        self, scenarios: ScenariosService, recorder: AgentRecorder, settings: Settings
    ) -> None:
        self._scenarios = scenarios
        self._recorder = recorder
        self._settings = settings

    async def fetch(
        self, run: RunRow, email: EmailRow, classification: Classification
    ) -> list[Observation]:
        outcomes = await self._scenarios.run_fetches(email.owner_id, email, classification)
        observations = []
        for outcome in outcomes:
            text = self._clean(outcome.text)
            name = f"{STEP_PREFIX}{outcome.scenario.name}"
            await self._recorder.step(
                run.id,
                StepType.TOOL,
                name,
                StepStatus.OK if outcome.ok else StepStatus.ERROR,
                {"scenarioId": str(outcome.scenario.id)},
                {"status": outcome.status, "result": truncate(text, OBSERVATION_MAX_CHARS)},
            )
            action = AuditAction.API_CALL_OK if outcome.ok else AuditAction.API_CALL_FAILED
            await self._recorder.log(run.id, AuditActor.SYSTEM, action, audit_payload(outcome))
            if detect_injection(text):
                await self._recorder.log(run.id, AuditActor.SYSTEM, AuditAction.INJECTION_SUSPECTED)
            observations.append(
                Observation(
                    name, outcome.ok, truncate(text, OBSERVATION_MAX_CHARS), grounded=outcome.ok
                )
            )
        return observations

    def _clean(self, text: str) -> str:
        return mask_pii(text).text if self._settings.PII_MASKING_ENABLED else text
