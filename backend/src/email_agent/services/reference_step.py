from email_agent.config import Settings
from email_agent.constants.enums import AuditAction, AuditActor, StepStatus, StepType
from email_agent.constants.limits import PAGE_PROMPT_MAX_CHARS
from email_agent.models.agent import Observation
from email_agent.models.domain import RunRow
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.services.page_reader import PageReader, PageResult
from email_agent.utils.injection_detector import detect_injection
from email_agent.utils.pii_masker import mask_pii

STEP_PREFIX = "Page: "


class ReferenceStep:
    def __init__(self, reader: PageReader, recorder: AgentRecorder, settings: Settings) -> None:
        self._reader = reader
        self._recorder = recorder
        self._settings = settings

    async def fetch(self, run: RunRow) -> list[Observation]:
        observations = []
        for url in run.reference_urls:
            page = await self._reader.read(url)
            observations.append(await self._record(run, page))
        return observations

    async def _record(self, run: RunRow, page: PageResult) -> Observation:
        name = f"{STEP_PREFIX}{page.host}"
        text = self._clean(f"{page.title}\n{page.text}".strip() if page.ok else page.text)
        await self._recorder.step(
            run.id,
            StepType.TOOL,
            name,
            StepStatus.OK if page.ok else StepStatus.ERROR,
            {"url": page.url},
            {"title": page.title, "chars": len(page.text)} if page.ok else {"reason": page.text},
        )
        action = AuditAction.PAGE_READ if page.ok else AuditAction.PAGE_FAILED
        await self._recorder.log(run.id, AuditActor.SYSTEM, action, {"host": page.host})
        if page.ok and detect_injection(text):
            await self._recorder.log(run.id, AuditActor.SYSTEM, AuditAction.INJECTION_SUSPECTED)
        return Observation(name, page.ok, text, PAGE_PROMPT_MAX_CHARS, grounded=page.ok)

    def _clean(self, text: str) -> str:
        return mask_pii(text).text if self._settings.PII_MASKING_ENABLED else text
