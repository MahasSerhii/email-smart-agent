import logging
import re
from pathlib import Path

from email_agent.constants.limits import KB_RESULT_LIMIT, KNOWLEDGE_BASE_FOLDER
from email_agent.models.domain import KbHit
from email_agent.repositories.kb import KbRepository
from email_agent.utils.keyword_query import build_keyword_query

logger = logging.getLogger(__name__)

HEADING = re.compile(r"^#\s+(.+)$", re.MULTILINE)
MARKDOWN_GLOB = "*.md"


class KbService:
    def __init__(self, repository: KbRepository, data_dir: str) -> None:
        self._repository = repository
        self._folder = Path(data_dir, KNOWLEDGE_BASE_FOLDER)

    async def load(self) -> int:
        files = sorted(self._folder.glob(MARKDOWN_GLOB))
        for file in files:
            content = file.read_text(encoding="utf-8")
            heading = HEADING.search(content)
            await self._repository.upsert(
                file.stem, heading.group(1) if heading else file.stem, content
            )
        logger.info("knowledge_base_loaded articles=%s", len(files))
        return len(files)

    async def search(self, query: str) -> list[KbHit]:
        return await self._repository.search(build_keyword_query(query), KB_RESULT_LIMIT)
