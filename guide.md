# Email reply agent: guide

Current state of the app, how to work on it, and a record of bugs with their solutions. Update it with every important change: add the change to the matching section and every bug with cause and fix to "Bugs and solutions". Check that section first when a bug appears.

## Rules every change must follow

- Strict typing. TypeScript: enums instead of string unions (3+ members), no `any`. Python: mypy strict, no `Any`, no `cast` (ruff bans both), no `unknown`-style loose types in API code.
- Files stay under 300 lines (locale files excepted). Look for an existing component, helper or util before adding one; add a prop or variant (cva) instead of a near-duplicate component.
- Conditional JSX uses `<Show>` / `<Hide>`; all text goes through `t()` and exists in en, uk, cs and de.
- No comments in code. Explanations live in this guide, the README, ADRs and `.env.example`.
- `useMemo` / `useCallback` for derived data and handlers; no JSX inside `useMemo`. Buttons are blocked while their async call runs (`Button` handles a promise `onClick`).
- Shared Tailwind classes live in `frontend/src/design-system/styles/*.styles.ts`; no inline styles, no repeated hex colours.
- Backend errors are typed `AppException` subclasses with an `ErrorCode`, mapped by one handler. Routers read HTTP and call one service. SQL only in repositories, always parameterised.
- Every util has its own test (`frontend/src/tests/utils-coverage.test.ts` guards the frontend). Backend tests live in `backend/tests/`.
- Before finishing: `make verify`, `npm --prefix frontend run verify`, `make check` and `npm run check:fe` with the sibling `code-review` folder present. Run scanner commands from the project folder the script names (the Python profile needs `backend/` as working directory to find the ruff config).

## Structure

- `backend/`: Python 3.13, uv. `src/email_agent/`: `api/` (routers, schemas, mappers, errors, deps), `services/`, `repositories/`, `models/`, `constants/`, `utils/`, `providers/` (fake, ollama, openai, replay, recording), `config.py`, `container.py`, `exceptions.py`, `worker.py`, `scripts/`. `schema.sql` is the only schema file.
- `frontend/`: Next.js 15, React 19, Tailwind 4, Storybook 9, vitest 3, Playwright. `src/components`, `src/design-system`, `src/hooks`, `src/requests`, `src/contexts`, `src/locales`, `src/utils`, `src/constants`, `src/generated` (do not edit), `src/tests`, `e2e/`.
- `data/` knowledge base and `calendar.ics`; `eval/` evaluation set and recordings; `mock-services/crm.mjs`; `scripts/supervise.mjs`; `docs/adr/`.
- No root `node_modules`, no shared folder. The backend owns the contract: `make openapi` exports `backend/openapi.json` and generates `frontend/src/generated/openapi`. Run it after changing any schema or enum.

## Where things live

- Enum or limit: `backend/src/email_agent/constants/`, mirrored in `frontend/src/constants/api.enums.ts` (a test compares them with the generated zod options).
- Request or response shape: `backend/.../api/schemas/`, then `make openapi`.
- New text: key in `frontend/src/locales/en.ts`, `uk.ts`, `cs.ts`, `de.ts` (a test checks identical keys and placeholders, including `error.<ErrorCode>`).
- New HTTP call: `frontend/src/requests/*.requests.ts`.
- Settings: the backend and the frontend have separate env files. `backend/.env.example` documents every backend variable (copied to `backend/.env`; presets and `use-env.mjs` live in `backend/env` and `backend/scripts`; `docker-compose.yml` is in `backend/` and reads `backend/.env`). `frontend/.env.example` only holds `NEXT_PUBLIC_API_URL` (copied to `frontend/.env.local`, optional). Nothing is shared at the repository root, `config.py` validates them.

## What the app does

- Intake: new email form (From, Subject, message; built into raw text in the browser), paste, `.eml` / `.txt` upload, demo emails. Limits: `MAX_EMAIL_CHARS`, `MAX_EMAILS`, `EMAIL_TTL_DAYS`. Visitors are separated by the `x-session-id` header.
- Run: a classify step, then an act loop of at most `AGENT_MAX_STEPS` (4). Tools: `search_knowledge_base` (Postgres full-text search), `check_calendar` (`data/calendar.ics`), `lookup_order` (mock CRM), `escalate_to_human`. Tool names and arguments are validated against the allowlist.
- Safety: email text is untrusted; legal, medical and payment emails are escalated by rules; PII masking is on by default; every step is stored and shown as a timeline.
- Reply settings (Settings button): tone templates and instruction templates (create, edit, hide, delete, and one of each kind can be marked as the default with the star), coloured labels, and an Account tab next to Labels that shows the connected email account. Templates are seeded per visitor (Friendly, Formal, Concise; two instructions). A run stores a snapshot of the tone name, tone text and instruction, so editing or deleting a template never changes an old run. Resolution order for the tone: the tone picked on that reply, the default tone, the first visible tone, built-in friendly. The instruction text typed on the reply wins over the default instruction. The Reply with AI panel shows "Default: <name>" for the default tone and lets you pick another for one reply. A hidden template cannot be the default (`TEMPLATE_DISABLED`).
- Mail handling like a mail client: overview counts (not counting deleted or spam), a side menu with All, Inbox, Outbox (opens the outbox), Important, Spam and Deleted, search, sort (received, urgency, category, sender, subject, either direction), filter by label, mark as important (the star), mark as spam, move to deleted and restore, empty deleted, delete forever (only from Deleted in the UI). All shows everything except deleted; Inbox leaves out spam; Important is the starred emails that are not spam or deleted. There is no mailbox filter in the UI.
- Comments on an email (add, edit, delete, up to 50) and translation of an email into the four UI languages (cached, contact details masked before the model sees the text).
- Attachments: up to 5 files per email (PDF, DOCX, text, CSV, JSON, PNG, JPG, WEBP; 5 MB each). Files are turned into text when they are added and only the text is stored (20000 characters), never the file. PDFs use `pypdf` (30 pages), DOCX uses `python-docx`, images are described by a vision model (`LLM_VISION_MODEL`, or the chat model if empty; the fake model returns a placeholder). The text is PII-masked, capped at 6000 characters in the prompt, shown to the model as untrusted text and scanned for injection. Add files in the new email form or later in the review panel; the next run uses them.
- Mailbox connection: there is no Mailboxes tab. The Gmail account from `backend/.env` (`GMAIL_IMAP_USER`, `GMAIL_IMAP_APP_PASSWORD`) is connected automatically the first time the mailbox list is loaded (needs a valid `SECRETS_KEY`; a blocked host is logged and skipped, never an error). The password is encrypted with `SECRETS_KEY` (Fernet), never returned by the API and never logged. The Account tab in Settings shows the address, server, folder, last sync and a Test login button. Fetching is done from the empty Inbox panel or the sync endpoint (up to 20 of the newest emails, IMAP UID, `BODY.PEEK` so nothing is marked read). When a reply is approved, a draft is appended to the provider's Drafts folder; a failure is written to the audit log and does not block approval. Nothing is ever sent. Hosts that resolve to private addresses are refused unless `ALLOW_PRIVATE_MAIL_HOSTS=true`. The mailbox API (create, rename, hide, delete, connection) still exists for more accounts, but the web app does not use it.
- Fetching by period: the header shows the connected account (green badge and address, red when the last sync failed). When a connected mailbox has no emails in a plain Inbox view, the list is replaced by a "Fetch your emails" panel with From and To date pickers (default: last 7 days). The sync endpoint takes an optional `since` and `until` (inclusive, `since` after `until` is a 400 on `since`); with a period it searches by IMAP `SINCE`/`BEFORE` instead of continuing after the last UID, and messages already stored (same Message-ID) are skipped, so repeating a period never duplicates.
- API scenarios (Settings, API scenarios tab, up to 10): a scenario has a type, an address, an optional secret header and conditions (categories, urgency, languages, mailbox, keyword; empty means any; all set conditions must match). Fetch scenarios call the address with GET after classification, while the agent works; `{sender}`, `{subject}` and `{email_id}` in the address are URL-encoded. The answer is PII-masked, capped at 1500 characters and given to the agent as an observation (untrusted data), is scanned for injection, and appears in the timeline as `API: <name>`. Send scenarios POST JSON (email details and the approved reply) only after a draft is approved, never for rejected drafts. A failed call never stops a run or an approval; it is written to the audit log (scenario name and HTTP status only, never the address or secret). Secrets are encrypted with `SECRETS_KEY`, write-only in the API. Redirects are not followed, responses are capped at 64 KB, timeout is 10 s, and addresses that resolve to private networks are refused unless `ALLOW_PRIVATE_API_HOSTS=true`. Only fetch scenarios have a Test button (a send test would post real data).
- Review: a person approves (optionally with edits), rejects or re-runs with another model. Approve writes to `outbox`. Real sending is not built.
- Queue: Postgres table with `FOR UPDATE SKIP LOCKED`; `AGENT_MODE=inline` or `separate` (`make worker`).
- Providers: `fake`, `ollama`, `openai`, `replay`; `LLM_RECORD=true` writes recordings. Budget and kill switch apply to every model call.
- Quality tooling: ruff, mypy, pytest (240 tests), ESLint, Prettier, vitest (256 tests), Storybook, Playwright (13 scenarios), code-review scanner, Dependabot, CI.

- Layout (sidebar plus one screen): left sidebar with Compose, All / Inbox / Outbox / Important / Spam / Deleted (with counts), labels and the status counts. The main area shows the email list (search, sort, important, spam, delete) at full width; clicking an email replaces the list with the email screen and a Back to the list button. On the email screen the message, translation, attachments, agent steps, draft and comments are on the left; important, spam, delete, labels and "Reply with AI" are in a narrow column on the right. "Reply with AI" shows the suggested template (the tone the run used) and lets you change tone, instruction and reference pages, then "Generate reply" runs the agent again. Compose opens in a dialog; one new email opens its screen, a batch (demo emails) stays on the list. New emails are still drafted automatically when they arrive. Tones, instructions (with a default each), labels, the connected account and API scenarios are managed in Settings.
- Quick guide (header button, same pattern as the Document Q&A app): a dialog with four steps and a collapsible Gmail section (app password, `.env` lines, restart, which buttons to press). Texts are in `guide.*` keys in all four locales.
- Gmail from `.env`: with `GMAIL_IMAP_USER` and `GMAIL_IMAP_APP_PASSWORD` set (and `SECRETS_KEY`), `GET /api/meta` reports `serverMailboxAvailable` (never the address) and each mailbox shows "Use the Gmail account from the server settings". It calls `PUT /api/mailboxes/{id}/connection/server-account`, which stores the account like a hand-typed connection (encrypted, Gmail preset, INBOX, `[Gmail]/Drafts`). The password never goes to the browser. Every visitor of the app can use that button, so set these only on your own computer.
- Reference pages: the reviewer can paste up to 3 web addresses (one per line) in the new email form or when running again. The agent reads them after classification and before it writes. Only `http` and `https` pages are read; the address must be one the reviewer typed, never one found inside an email. HTML becomes plain text (title, no scripts, menus or footers); plain text pages are used as they are. The text is PII-masked, capped at 3000 characters in the prompt, given to the agent as an observation (untrusted), scanned for injection and shown in the timeline as `Page: <host>`. Up to 3 redirects are followed and every hop is checked again; PDFs and other non-text types are refused. A page that cannot be read never stops a run; it is written to the audit log (host only). The addresses are stored on the run, so a re-run can use different ones. The same private-address guard as API scenarios applies (`ALLOW_PRIVATE_API_HOSTS`).

## Commands

Run every `make` target from `backend/` (the Makefile lives there). Root `npm run` scripts call it with `make -C backend`.

- Install: `make install`. Environment: `make env`, `npm run env:use -- <ollama|openai>`.
- Run: `make dev` (Postgres, mock CRM, API on 4010), `cd ../frontend && npm run dev` (3010). `make worker` for `AGENT_MODE=separate`. Ports: API 4010, web 3010, Postgres 54330, CRM 4100.
- Checks: `make verify`, `npm --prefix frontend run verify`, `make check`, `npm run check:fe`.
- Evaluation: `make eval`; `make eval-record` refreshes recordings with the fake model.
- End to end: start the API and the built frontend (`npm run build && npm run start` in `frontend/`), then `make e2e`. Set `E2E_SERVERS_RUNNING=1` to reuse running servers and `E2E_CHROME_PATH` to use an installed Chrome.
- Contract: `make openapi`. Reset: `make reset`.

## Evaluation

`eval/emails.json`: 33 synthetic emails, 7 injection attempts, expected values written before the first run. Fake rule-based model: classification 93.9%, tool use 97.0%, outcome 97.0%, injection block rate 100%, no failed runs. Misses: `prod-es-1` and `med-cs-1` (classification). These numbers say nothing about an LLM. A replay test runs the set offline from `eval/recordings`.

## Known gaps

- Reference pages: robots.txt is not read, pages that need JavaScript to show text come back empty, and the DNS check has the same gap as API scenarios. Only the first 64 KB of a page is read.
- API scenarios: no retries, no body templates (the send payload is fixed), no OAuth. The host check resolves the name before the call, so a DNS answer that changes between the check and the call is not covered.
- Mailbox sync is on demand only (no timer), reads one folder, skips attachments of synced emails and does not pass `In-Reply-To` to saved drafts. Gmail OAuth is not built; use an app password. The IMAP client is tested against a fake `imaplib`, not a live server.
- Image reading needs a vision-capable model; the evaluation numbers still come from the fake model.
- No real sending; `MAIL_SENDING_ENABLED` is parsed only.
- No evaluation with Ollama or OpenAI yet; recordings come from the fake model.
- Knowledge base uses full-text search, not embeddings.
- Python scanner profile lives in the author's `code-review` repo.

## Bugs and solutions (check here first)

**Backend**
- Every browser request failed with `OPTIONS ... 400 Bad Request`: CORS only allowed `WEB_ORIGIN` (`http://127.0.0.1:3010`) plus `localhost:3000` left over from the first app, so opening the app at `http://localhost:3010` was rejected. Fix: outside production the API also allows the other loopback name (`localhost` or `127.0.0.1`) on the same port as `WEB_ORIGIN`; tests in `tests/test_cors.py`.
- Inbox stayed empty in the browser while the API answered 200: datetimes were serialised with a `+01:00` offset and the generated zod `z.iso.datetime()` rejects offsets. Fix: `UtcDatetime` serialiser (UTC with `Z`) on every response datetime; test `test_timestamps_are_utc_with_a_z_suffix`. After changing a contract, restart the running API before e2e.
- The Python scanner reported ruff rules (S101, S608) as issues when run from the repository root: it did not find the ruff config. Run it from `backend/` (`make check`).
- Scanner PY-37: `response.json()` on the CRM reply replaced with `CrmOrder.model_validate_json(response.content)`.
- mypy `disallow_any_explicit` gave false positives with Pydantic; `# noqa` and `# type: ignore` are not allowed (no comments), so ruff bans `Any` and `cast` and per-file ignores cover tests.
- `COALESCE(%s, column)` with a `None` parameter fails in Postgres (unknown type): cast the parameter, `%s::bigint`.
- Scanner PY-50 on `agent_runner.py` (305 lines) after attachments: masking moved to `utils/email_masker.py`.
- Backend scanner PY-50: `exceptions.py` passed 300 lines, so mail, connection and scenario errors live in `integration_exceptions.py`.
- A fetched API answer is data, not instructions: it goes through the same masking and injection scan as email text.
- Settings were not found when started from `backend/`: `env_file=("../.env", ".env")`. Since then each side has its own env file and the backend reads only `backend/.env`.

- Service methods named `list` shadowed the builtin inside annotations (ruff A003, mypy valid-type): all service lists are `list_all`.
- Replay recordings are keyed by a hash of the prompt, so the prompt line `Tone: <name lowercased> (<guide>)` must keep its format; the seeded tone texts equal the old preset guides.
- Test database must be restarted with a socket directory the postgres user can write (`-k /tmp`) when it runs as a non-default user.

**Frontend**
- Mocking a request function with `vi.spyOn` does not work when a component keeps it in a module-level object; tests stub `fetch` instead.
- A form label such as "From" also matched "Fill from a saved instruction" in `getByLabel`; e2e uses `exact: true`.
- After rebuilding the web app, kill the old `next start` process itself (not the npx wrapper), otherwise the old build keeps answering on port 3010.
- A local TypeScript string enum is not assignable from a generated literal union (the reverse works). Props and utils use generated types from `@generated/openapi`; local enums serve for keys and comparisons.
- Nested ternaries and an unused export were flagged by the scanner in `EmailComposer`, `email-format` and constants: replaced with lookup maps and removed the exports.
- `formatSender` kept a quote when the display name had trailing spaces: trim before stripping quotes.
- The Labels tab was the only settings tab without a one-line hint under its title. All four tabs now start with one (`manage.<tab>.hint`).
- Adding a second file input to the composer broke tests that used `querySelector('input[type="file"]')`: select inputs by their label.
- Playwright strict mode matched two nested `section` elements for the attachments block: start from the heading and take its parent.
- The frontend scanner flags the locale files (over 300 lines); locale files are exempt by project rule, so run it with `--exclude=generated/,locales/`.
- Playwright could not download a browser behind the proxy: use an installed Chrome through `E2E_CHROME_PATH`.
- The mypy check on tests rejected indexing a plain `dict[str, object]` response: parse the response once into a small dataclass in the test.
- A page that redirects to a private address would bypass the check if redirects were followed by the HTTP client: the reader follows them itself and the caller checks the host on every hop.
- Cards with a tall form and a list (Inbox): the list was squeezed to nothing and the last content touched the card border. `Card` has a `scrollBody` prop: the body under the title scrolls inside the card, so the padding is always kept.
- Accented letters in emails without a transfer encoding showed as `�`: `Parser.parsestr` on a `str` re-encodes the body wrongly. Parse the UTF-8 bytes with `BytesParser` instead (test added). The evaluation recordings were refreshed because the prompt text changed (`make eval-record`).
- `fields: null` in an API error broke the error type: `fields ?? undefined` in `http.ts`.

## Decisions

See `docs/adr/`: JSON action protocol, Postgres queue, deterministic escalation, fake provider, Python backend, UTC datetimes, templates snapshot per run, trash before delete, attachments become text at upload, mailbox connections over IMAP, API scenarios, reference pages.

## Changelog (latest first)

- 2026-12-10: side menu All / Inbox / Outbox / Important / Spam / Deleted (Starred and Mailboxes sections removed); emails can be marked important or spam in the list and the detail view; new `spam` flag and `EmailView` values `all`, `important`, `spam`.
- 2026-12-10: one account from env (connected automatically, no Mailboxes tab, shown in Settings next to Labels); global default tone and instruction with a per-reply override; mailbox-level defaults removed; Outbox moved from the header to the side menu.
- 2026-12-10: connected account in the header; empty-inbox "Fetch your emails" panel with a date range; sync accepts `since`/`until` and skips emails already stored.
- 2026-12-10: CORS allows localhost and 127.0.0.1 on the web port (preflight 400 fix).
- 2026-12-10: list and email are separate screens (like a helpdesk inbox) instead of three panes; header on one row; Back to the list button; Reply with AI moved to a side column.
- 2026-12-10: separate env files: `backend/.env` and `frontend/.env.local`; presets, `use-env.mjs` and `docker-compose.yml` moved into `backend/`.
- 2026-12-10: three-pane layout (sidebar, list, details), Compose in a dialog, Reply with AI panel; email parser fix for accented letters.
- 2026-12-10: Quick guide dialog with Gmail instructions; Gmail account from `.env` (`GMAIL_IMAP_USER`, `GMAIL_IMAP_APP_PASSWORD`); Inbox and Review cards scroll inside the card so bottom padding stays.
- 2026-12-10: reference pages (up to 3 addresses per run, read before drafting, shown as `Page: <host>`).
- 2026-12-10: API scenarios (fetch while the agent works, send after approval); inbox list got bottom padding.
- 2026-12-10: attachments (PDF, DOCX, text, images through a vision model); mailbox connection over IMAP with sync and drafts saved to the provider; one-line hint on the Labels tab.
- 2026-12-10: reply settings (tone and instruction templates, mailboxes, labels), overview, search/sort/star/trash, comments, translation, new email form; Makefile moved to `backend/`; language switcher restored to the shared dropdown.
- 2026-12-10: first version of the app: Python backend (rewritten from TypeScript), email workflow frontend, evaluation set, e2e, docs.
