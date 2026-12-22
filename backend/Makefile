SHELL := /bin/bash
ROOT := ..
COMPOSE := docker compose

.PHONY: help install env up down setup dev worker test lint typecheck verify eval eval-retrieval eval-record openapi check reset e2e

help:
	@echo "make install      install backend (uv) and frontend (npm) dependencies"
	@echo "make dev          start Postgres + mock CRM, set up the schema, run the API (touches the backend only)"
	@echo "make worker       run the agent worker as a second process (AGENT_MODE=separate)"
	@echo "make test         backend tests (needs Postgres from make up and the mock CRM)"
	@echo "make verify       ruff, mypy and pytest for the backend"
	@echo "make eval         run the evaluation set with the provider from .env"
	@echo "make eval-retrieval  measure source search recall and off-topic false answers (uses EMBEDDING_MODEL from .env)"
	@echo "make eval-record  re-record model replies with the fake model into eval/recordings"
	@echo "make openapi      export frontend/openapi.json from the API and regenerate the frontend client"

install:
	uv sync
	npm --prefix $(ROOT)/frontend install

env:
	@test -f ./.env || node scripts/use-env.mjs fake

up:
	$(COMPOSE) up -d --wait db mock-crm

down:
	$(COMPOSE) down

setup: env up
	set -a; . ./.env; set +a; uv run python -m email_agent.scripts.setup_db

dev: setup
	set -a; . ./.env; set +a; uv run uvicorn email_agent.main:app_factory --factory --reload --host 127.0.0.1 --port $$API_PORT

worker: env
	set -a; . ./.env; set +a; uv run python -m email_agent.worker

reset: env up
	set -a; . ./.env; set +a; uv run python -m email_agent.scripts.setup_db --reset

test: env up
	$(COMPOSE) exec -T db psql -U agent -d postgres -c "CREATE DATABASE email_agent_test" || true
	set -a; . ./.env; set +a; TEST_DATABASE_URL=$${DATABASE_URL%/*}/email_agent_test uv run pytest

lint:
	uv run ruff check src tests && uv run ruff format --check src tests

typecheck:
	uv run mypy src

verify: lint typecheck test

eval: setup
	set -a; . ./.env; set +a; uv run python -m email_agent.scripts.run_eval

eval-retrieval: setup
	set -a; . ./.env; set +a; uv run python -m email_agent.scripts.retrieval_eval

eval-record: setup
	set -a; . ./.env; set +a; LLM_PROVIDER=fake LLM_RECORD=true uv run python -m email_agent.scripts.run_eval

openapi:
	uv run python -m email_agent.scripts.export_openapi $(ROOT)/frontend/openapi.json
	npm --prefix $(ROOT)/frontend run generate:types

check:
	node ../../../code-review/check.mjs --profile=py --src=.
	cd $(ROOT)/frontend && node ../../../code-review/check.mjs --profile=fe --src=./src --exclude=generated/

e2e:
	cd $(ROOT)/frontend && npm run e2e
