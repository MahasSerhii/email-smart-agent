from datetime import datetime

from pydantic import BaseModel, ConfigDict

from email_agent.constants.thread import ThreadRole


class ThreadMessage(BaseModel):
    model_config = ConfigDict(frozen=True)

    role: ThreadRole
    subject: str
    body: str
    at: datetime
