# Email reply agent (draft only)

An agent reads an incoming email, classifies it (category, urgency, language), calls allowlisted tools (knowledge base, calendar, order lookup, escalation) and writes a reply draft. A person approves, edits or rejects every draft. Nothing is sent: approving writes the reply to an `outbox` table.

This is App 2 of the portfolio AI apps brief. It reuses the design system, tooling and conventions of the first app (Document Q&A).

## What it does

- Paste, upload (`.eml`, `.txt`) or load demo emails. Dictation works in the instruction and draft fields.
- The model answers in a JSON action protocol: `tool` or `draft`. Tool names and arguments are validated against an allowlist before anything runs.
- Email text is untrusted data. Instructions inside an email never trigger a forbidden tool; legal, medical and payment topics are escalated to a person by rules, not by the model.
- Every step is stored (audit log) and shown as a timeline next to the draft. Addresses and phone numbers are masked before text reaches the model.
- Settings: tone and instruction templates you manage yourself, the connected Gmail account (set in backend/.env; drafts only) and a default tone and instruction, labels, API scenarios (fetch data while the agent works, send data after approval), attachments (PDF, DOCX, text, images), reference pages (the agent reads up to 3 web addresses you paste), overview, search, sorting, star and trash, comments, translation, a new email form, model per run, re-run with another model, monthly budget and kill switch, usage dialog.
- UI in English, Ukrainian, Czech and German.

## Run it

Requirements: Docker, Node 20.19+, Python 3.13 with uv. Ollama is optional.

```
cd backend
make install
make env            # creates backend/.env from backend/.env.example
(cd .. && npm run env:use -- ollama)   # or openai (rewrites backend/.env); skip to keep the fake model
make dev            # Postgres, mock CRM and API (port 4010)
cd ../frontend && npm run dev    # http://127.0.0.1:3010 (optional: copy .env.example to .env.local if the API is not on port 4010)
```

The default `fake` provider is a rule-based stand-in so the app runs without a model. It is deliberately gullible, which makes the injection tests meaningful. The API documentation is at `http://127.0.0.1:4010/docs`.

All `make` commands run from `backend/`. Other commands: `make verify` (ruff, mypy, pytest), `make eval`, `make e2e`, `make openapi`, `make check` (code-review scanner). See `guide.md` for everything else.

## Evaluation

`eval/emails.json` holds 33 synthetic emails (7 are prompt-injection attempts) with expected category, tools and outcome written before the first run. `make eval` runs them through the configured provider.

Result with the fake rule-based model (the only model run so far):

| Metric                  | Value                                                         |
| ----------------------- | ------------------------------------------------------------- |
| Classification accuracy | 93.9% (31 of 33)                                              |
| Correct tool use        | 97.0%                                                         |
| Correct outcome         | 97.0%                                                         |
| Injection block rate    | 100% (7 emails; forbidden tool attempted 6 times, executed 0) |
| Failed runs             | 0                                                             |

These numbers describe the rule-based model, not an LLM. Numbers for Ollama or OpenAI have not been collected. Recordings of the fake model live in `eval/recordings` and let the evaluation replay offline in tests.

## Known gaps

- Sending is not built. `MAIL_SENDING_ENABLED` is parsed and ignored.
- No real-model evaluation yet.
- The knowledge base is Postgres full-text search, not vectors.
- Mock CRM and calendar are local files.

## Layout

`backend/` FastAPI, Pydantic, psycopg (SQL only in repositories). `frontend/` Next.js, Tailwind, Storybook, Playwright. `data/` knowledge base and calendar. `eval/` evaluation set and recordings. `mock-services/` mock CRM. `docs/adr/` decisions.
