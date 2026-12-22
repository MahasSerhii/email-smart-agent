FROM python:3.13-slim AS build
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY src ./src
COPY schema.sql ./
COPY data ./data
COPY eval ./eval
COPY demo ./demo
RUN uv sync --frozen --no-dev

FROM python:3.13-slim
RUN useradd --create-home --uid 10001 app
WORKDIR /app
COPY --from=build --chown=app:app /app /app
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1 NODE_ENV=production API_PORT=4010
USER app
EXPOSE 4010
HEALTHCHECK --interval=15s --timeout=3s CMD python -c "import os,urllib.request;urllib.request.urlopen('http://127.0.0.1:'+os.environ['API_PORT']+'/api/health')"
CMD ["sh", "-c", "python -m email_agent.scripts.setup_db && exec uvicorn email_agent.main:app_factory --factory --host 0.0.0.0 --port ${API_PORT}"]
