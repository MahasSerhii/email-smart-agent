import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from urllib.parse import urlsplit

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from email_agent.api.errors import register_error_handlers
from email_agent.api.routers import (
    activity,
    agent_policy,
    auto_reply,
    badge_settings,
    drafts,
    email_actions,
    emails,
    labels,
    mailboxes,
    models,
    priority,
    reply_rules,
    scenarios,
    sources,
    system,
    templates,
)
from email_agent.config import AgentMode, Environment, Settings, load_settings
from email_agent.container import Container, build_container

API_TITLE = "Email reply agent API"
API_DESCRIPTION = (
    "Submit an email, let the agent classify it and prepare a draft, then approve, edit or "
    "reject it. Nothing is ever sent. Every error uses one body: "
    "{ error: { code, message, requestId, fields? } }."
)
LOCAL_HOSTS = ("localhost", "127.0.0.1")
CORS_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"]


def allowed_origins(settings: Settings) -> list[str]:
    origins = [settings.WEB_ORIGIN]
    parts = urlsplit(settings.WEB_ORIGIN)
    if settings.NODE_ENV is not Environment.PRODUCTION and parts.hostname in LOCAL_HOSTS:
        port = f":{parts.port}" if parts.port else ""
        origins.extend(f"{parts.scheme}://{host}{port}" for host in LOCAL_HOSTS)
    return list(dict.fromkeys(origins))


def create_app(settings: Settings | None = None, container: Container | None = None) -> FastAPI:
    resolved = settings or load_settings()
    built = container or build_container(resolved)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
        await built.start()
        if resolved.AGENT_MODE is AgentMode.INLINE:
            built.worker.start()
        yield
        await built.stop()

    app = FastAPI(title=API_TITLE, description=API_DESCRIPTION, version="0.1.0", lifespan=lifespan)
    app.state.container = built
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins(resolved),
        allow_methods=CORS_METHODS,
        allow_headers=["*"],
    )
    register_error_handlers(app)
    for router in (
        activity.router,
        agent_policy.router,
        auto_reply.router,
        badge_settings.router,
        reply_rules.router,
        email_actions.router,
        emails.router,
        drafts.router,
        labels.router,
        templates.router,
        mailboxes.router,
        models.router,
        priority.router,
        scenarios.router,
        sources.router,
        system.router,
    ):
        app.include_router(router)
    return app


def app_factory() -> FastAPI:
    return create_app()
