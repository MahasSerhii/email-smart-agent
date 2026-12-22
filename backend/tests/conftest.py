import os
import subprocess
import time
from collections.abc import AsyncIterator, Iterator
from pathlib import Path
from uuid import UUID, uuid4

import httpx
import psycopg
import pytest
import pytest_asyncio

from email_agent.config import Settings
from email_agent.container import Container, build_container
from email_agent.main import create_app
from email_agent.models.llm import LlmProvider

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = Path(__file__).resolve().parents[1] / "schema.sql"
TABLES = "api_scenarios, mailbox_connections, attachments, email_comments, email_translations, email_labels, labels, reply_templates, mailboxes, seeded_owners, emails, agent_runs, run_steps, drafts, outbox, audit_log, kb_articles, llm_usage, app_settings, priority_rules, priority_levels, priority_seeded"
DEFAULT_TEST_URL = "postgresql://pgtest@localhost:5544/emailagent_test"


def make_settings(**overrides: str | int | float | bool) -> Settings:
    values: dict[str, str | int | float | bool] = {
        "API_PORT": 4000,
        "WEB_ORIGIN": "http://localhost:3000",
        "DATABASE_URL": os.environ.get("TEST_DATABASE_URL", DEFAULT_TEST_URL),
        "DATA_DIR": str(ROOT / "data"),
        "EVAL_DIR": str(ROOT / "eval"),
        "DEMO_DIR": str(ROOT / "demo"),
        "CRM_URL": "http://127.0.0.1:4199",
        "LLM_PROVIDER": "fake",
        "LLM_CHAT_MODEL": "fake-model",
        "LLM_TRANSCRIPTION_MODEL": "fake-stt",
        "LLM_PRICE_INPUT_PER_MTOK": 1.0,
        "LLM_PRICE_OUTPUT_PER_MTOK": 2.0,
        "LLM_PRICE_TRANSCRIBE_PER_MINUTE": 0.0,
        "MONTHLY_BUDGET_USD": 100.0,
        "NODE_ENV": "test",
    }
    values.update(overrides)
    return Settings.model_validate(values)


@pytest.fixture(scope="session")
def settings() -> Settings:
    return make_settings()


@pytest_asyncio.fixture(scope="session")
async def schema(settings: Settings) -> None:
    async with await psycopg.AsyncConnection.connect(settings.DATABASE_URL, autocommit=True) as db:
        await db.execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        await db.execute(SCHEMA.read_text(encoding="utf-8"))


@pytest_asyncio.fixture
async def container(settings: Settings, schema: None, crm_server: None) -> AsyncIterator[Container]:
    built = build_container(settings)
    await built.db.open()
    await built.db.execute(f"TRUNCATE {TABLES} CASCADE")
    await built.kb.load()
    yield built
    await built.crm.close()
    await built.db.close()


def container_with(settings: Settings, provider: LlmProvider) -> Container:
    return build_container(settings, provider)


@pytest.fixture
def owner() -> UUID:
    return uuid4()


CRM_PORT = 4199
CRM_SCRIPT = ROOT / "mock-services" / "crm.mjs"


@pytest.fixture(scope="session")
def crm_server() -> Iterator[None]:
    env = {**os.environ, "CRM_PORT": str(CRM_PORT)}
    process = subprocess.Popen(["node", str(CRM_SCRIPT)], env=env, stdout=subprocess.PIPE)
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        try:
            httpx.get(f"http://127.0.0.1:{CRM_PORT}/health", timeout=0.5)
            break
        except httpx.HTTPError:
            time.sleep(0.1)
    yield
    process.terminate()
    process.wait(timeout=5)


def new_client(container: Container) -> httpx.AsyncClient:
    app = create_app(container.settings, container)
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://test",
        headers={"x-session-id": str(uuid4())},
    )


@pytest_asyncio.fixture
async def client(container: Container) -> AsyncIterator[httpx.AsyncClient]:
    async with new_client(container) as api:
        yield api
