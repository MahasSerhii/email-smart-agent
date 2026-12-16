from email_agent.config import Settings
from email_agent.constants.enums import StepStatus, StepType
from email_agent.constants.thread import (
    THREAD_INTRO,
    THREAD_LABELS,
    THREAD_MESSAGE_MAX_CHARS,
    THREAD_PROMPT_MAX_CHARS,
    THREAD_STEP_NAME,
)
from email_agent.models.agent import Observation
from email_agent.models.domain import EmailRow, RunRow
from email_agent.models.thread import ThreadMessage
from email_agent.repositories.thread import ThreadRepository
from email_agent.services.agent_recorder import AgentRecorder
from email_agent.utils.pii_masker import mask_pii
from email_agent.utils.text_util import truncate
from email_agent.utils.thread_subject import normalize_subject


class ThreadStep:
    def __init__(
        self, threads: ThreadRepository, recorder: AgentRecorder, settings: Settings
    ) -> None:
        self._threads = threads
        self._recorder = recorder
        self._settings = settings

    async def fetch(self, run: RunRow, email: EmailRow) -> list[Observation]:
        history = await self._threads.history(
            email.owner_id,
            email.id,
            email.sender,
            normalize_subject(email.subject),
            email.received_at,
        )
        if not history:
            return []
        await self._recorder.step(
            run.id,
            StepType.TOOL,
            THREAD_STEP_NAME,
            StepStatus.OK,
            {"subject": normalize_subject(email.subject)},
            {"messages": len(history)},
        )
        lines = [THREAD_INTRO, *(self._line(message) for message in history)]
        return [Observation(THREAD_STEP_NAME, True, "\n".join(lines), THREAD_PROMPT_MAX_CHARS)]

    def _line(self, message: ThreadMessage) -> str:
        text = mask_pii(message.body).text if self._settings.PII_MASKING_ENABLED else message.body
        label = THREAD_LABELS[message.role]
        day = message.at.date().isoformat()
        return f"- {label} ({day}): {truncate(' '.join(text.split()), THREAD_MESSAGE_MAX_CHARS)}"
