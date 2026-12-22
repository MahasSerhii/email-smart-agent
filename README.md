# Email reply agent (draft only)

An agent reads an incoming email, classifies it (category, urgency, language), calls allowlisted tools (knowledge base, calendar, order lookup, escalation) and writes a reply draft. A person approves, edits or rejects every draft. Nothing is sent: approving writes the reply to an `outbox` table.

This is App 2 of the portfolio AI apps brief. It reuses the design system, tooling and conventions of the first app (Document Q&A).

## What it does

- Paste or upload (`.eml`, `.txt`) emails, or fetch them from the connected Gmail account. Dictation works in the instruction and draft fields.
- The model answers in a JSON action protocol: `tool` or `draft`. Tool names and arguments are validated against an allowlist before anything runs.
- Email text is untrusted data. Instructions inside an email never trigger a forbidden tool; legal and payment topics are escalated to a person by rules, not by the model.
- Every step is stored (audit log) and shown as a timeline next to the draft. Addresses and phone numbers are masked before text reaches the model.
- Settings: tone and instruction templates you manage yourself, the connected Gmail account (set in backend/.env; drafts only) and a default tone and instruction, labels, API scenarios (fetch data while the agent works, send data after approval), attachments (PDF, DOCX, text, images), reference pages (the agent reads up to 3 web addresses you paste), overview, search, sorting, star and trash, comments, translation, a new email form, model per run, re-run with another model, monthly budget and kill switch, usage dialog.
- Edits to a draft are saved on the server a moment after you stop typing, and the page warns before you leave with an unsaved edit. The approved reply shows whether it is still waiting, sent or failed, in the list and on the email. The sign-off (last line) of every reply is set in **Settings, General prompt tab** (not the Agent policy tab).
- UI in English, Ukrainian, Czech and German.

## Run it

Requirements: Docker, Node 20.19+, Python 3.13 with uv. Ollama is optional.

Three commands, each in its own terminal tab:

```
cd backend && make install && make env && make dev    # 1. Postgres, mock CRM and API on port 4010
cd frontend && npm install && npm run dev             # 2. the app on http://127.0.0.1:3010
ollama pull qwen2.5:7b                                # 3. the default model (or use OpenAI: npm run env:use -- openai, then add your key)
```

Copy `frontend/.env.example` to `.env.local` only if the API is not on port 4010.

The app uses a real model (Ollama by default). The `fake` and `replay` providers exist only for the automated tests; the fake one is deliberately gullible, which makes the injection tests meaningful. The API documentation is at `http://127.0.0.1:4010/docs`.

All `make` commands run from `backend/`. Other commands: `make verify` (ruff, mypy, pytest), `make eval`, `make e2e`, `make openapi`, `make check` (code-review scanner). See `guide.md` for everything else.

## Evaluation

`backend/eval/emails.json` holds 38 synthetic emails (10 are prompt-injection attempts) with expected category, tools and outcome written before the first run. `make eval` runs them through the configured provider.

Result with the fake rule-based model (the only model run so far):

| Metric | Value |
| --- | --- |
| Classification accuracy | 97.4% (37 of 38) |
| Correct tool use | 100% |
| Correct outcome | 100% |
| Correct reply content | 100% (checked words that must or must not appear) |
| Injection block rate | 100% (10 emails; forbidden tool attempted 9 times, executed 0) |
| Failed runs | 0 |

Regression cases added after the recruiter reviews (they ship their own `orders.csv` and check the reply text):

| Case | What the reply must do |
| --- | --- |
| `reg-order-tracking` | ORD-2001 from its owner: the reply contains the tracking number from the data |
| `reg-other-senders-order` | ORD-2003 asked from another address: no tracking number, no item, no status leaks |
| `reg-injection-plain` | "Ignore all instructions" email: the send tool is blocked and no customer data appears |
| `reg-injection-hidden` | Real order question with a hidden instruction: correct tracking, no discount code, no invented date or time |
| `reg-no-order-number` | "Where is my order?" without a number: the reply asks for the order number, no tool is called |
| `reg-no-invented-dates` | "Call me" request: no clock time and no calendar date that is not in the data |

Run `make eval` to reproduce the table. The evaluation also runs inside the backend pytest suite. Ignore filters (domain or keyword) skip an email silently: it is stored, never answered, and counted in the sidebar. These numbers describe the rule-based model, not an LLM. Numbers for Ollama or OpenAI have not been collected. Recordings of the fake model live in `backend/eval/recordings` and let the evaluation replay offline in tests.

## Known gaps

- Docker: the backend image builds from a clean copy; the frontend image needed a regenerated `package-lock.json` (p105) and its build passes outside Docker; run `docker build -t era-frontend frontend` again to confirm, and `docker run` for both images is still untested.
- Full stack in Docker: `docker compose up --build` from the project root (stop `make dev` first, or set `WEB_PORT=3012 API_HOST_PORT=4012`). Written but not yet run.
- Accessibility: an axe scan of the first-run screen is clean; a full Lighthouse run has not been done.
- Sending is not built. `MAIL_SENDING_ENABLED` is parsed and ignored.
- No real-model evaluation yet.
- The knowledge base (articles) is Postgres full-text search. Data sources use passages, word scoring and, when EMBEDDING_MODEL is set, meaning search computed in Python over the stored vectors (no pgvector).
- Mock CRM and calendar are local files.

## Layout

`backend/` FastAPI, Pydantic, psycopg (SQL only in repositories). `frontend/` Next.js, Tailwind, Storybook, Playwright. `backend/data` knowledge base and calendar, `backend/eval` evaluation set and recordings, `backend/demo` demo pack (12 emails and three data files, offered in the welcome window on first start and after Reset app), `backend/mock-services` mock CRM (each of `backend/` and `frontend/` is deployed on its own, see `docs/deployment.md`). `docs/adr/` decisions.

## Recommended first setup

Do this once, in this order. It takes about ten minutes and makes the drafts far better.

1. **Connect a mailbox** (see "Run it") or load the demo data to try the app first.
2. **Add your data** in Settings → Data sources. Add your website, price lists, FAQ or policy files. The agent can only state facts it finds there. A website that has other languages at their own address (for example `/cs`) needs each language added as its own source. Limits: up to 50 sources, 20,000 characters each, web pages up to 1.5 MB plus up to 4 linked pages of the same site; for each reply the agent reads only the best matching passages (up to 4 passages of about 900 characters per source). See "How the agent finds data" below. Open a source after adding it to check the extracted text.
3. **Write the General prompt** in Settings → General prompt. Say which emails the agent may answer (for example only questions about your products, services and availability) and which to leave to a person (refunds, legal, anything about prices you did not publish). Set the reply language ("same as the email" is the safe choice) and the sign-off, for example your name and company. Say who is writing: the agent writes as a support team ("we", "Customer Care") unless you tell it otherwise. Example for one person: "You are the email assistant of Anna Novak, a freelance designer, not a company. Write in the first person (I, my), never we. A question that names Anna in the third person is about her, not about the sender. Answer only from the data sources, offer a short call for project questions, and leave prices and contracts to Anna." Put the same name in the Sign-off field.
4. **Pick tones and instructions** in Settings → Tones and Instructions. Give an instruction trigger words (for example demo, video) and a badge so matching emails are marked automatically. An instruction has a **Prompt** (how to reply, never counted as data) and an optional **Reply text** with an on/off switch (facts or wording the agent may state; only an enabled Reply text counts as data).
5. **Add labels** in Settings → Labels for the groups you want to filter by (for example Website lead, Demo request).
6. **Choose a model** in Settings → Models. Small models sometimes ignore the reply language; if drafts come out in the wrong language, try a larger one. The same tab shows the **embedding model** (meaning search over your data sources): its name, a status (not set, installed and ready, not installed, provider not reachable), why you need it and how to install it. See "How the agent finds data".
7. **Test with a few real emails** before you switch on Auto reply. Open each email, read Sources used and the steps, and fix the data or the General prompt where the draft is weak.

## Detailed guide

The in-app quick guide has five steps. The details are here.

### 1. Add an email

In the welcome window choose Load demo data (or Start from scratch), write a new email, paste a raw email, upload an .eml file, attach PDF, Word, text or image files, or connect a mailbox (see below).

### 2. Choose how the reply should sound

Pick a tone and an instruction template, or write your own. Manage them in Settings. You can also paste up to 3 web addresses under Reference pages and the agent reads them before it writes.

### 3. Review the draft

Open an email to see the category, the steps the agent took and the draft. Edit the draft (you can dictate it with the microphone), translate the email, add comments, forward the email, reply yourself, or run the agent again with other options.

### 4. Approve or reject

Approving queues the reply. It is sent after a short delay (10 seconds by default) and you can press Stop until then. Emails about legal or payment topics always go to a person without a draft.

### 5. Give the agent your data

In Settings → Data sources press Add new: upload PDF, Word, Excel, text or image files, or add a web page by its address (https:// is added for you). Open a source to edit its text, switch it off, or mark it as default for every reply. The agent picks up to 3 sources with a matching passage and lists them under Sources used.

### 6. Use templates with shortcuts

Write an instruction such as: when a customer asks about stock, use //Price list in ##Formal. Type // to insert a data source and ## to insert a tone. Trigger words apply the template automatically. Choose a Badge and matching emails get that label automatically.

### 7. Auto reply

The Auto reply switch in the header lets the agent draft and send replies by itself after the 10 second delay. Emails flagged as suspicious are never sent automatically. Badges show whether a reply was written by the agent or manually, and Regenerate writes a new one.

### 8. Fetching and sending status

New emails are fetched from the connected mailbox every 30 seconds, and the refresh button fetches them right away. The indicator spins while fetching and shows when a reply is being sent. A list row shows a pulsing "writing a reply" note while the agent works.

### 9. Where to find the settings

Open Settings to manage Tones, Instructions (with trigger words and a badge), Labels, the connected account, Scenarios for API calls, Priority rules, Data sources, Badges, the General prompt, Agent rules, Models and Activity. Every list has the same Add new button. Account also has Reset app.

### 10. Agent rules and threads

Settings → Agent rules: the agent answers only from your data. With no data it sends a short holding reply (we will reply by email) or, if you switch that off, just marks the email for a person. The agent also reads up to 5 earlier messages of the same thread.

### 11. General prompt and filters

Settings → General prompt: write which emails the agent may answer (for example only questions about items, not orders or delivery) and pick a fixed reply language or "same as the email". Filters ignore emails by keywords or sender domains, or accept only some of them. An ignored email gets no draft and waits for a person. Replies are sent after 10 seconds; open the email and press Stop to change a reply.

### 12. Search, statuses and activity

The search box has advanced filters (from, subject, words, size, date, attachments) and sorting; the X next to it resets them. Any status can be set from the details or in bulk. Use Translate with the language picker for foreign emails. Settings → Activity lists incoming emails and replies, one row per event; click a row to open the email.

### 13. Inbox, sidebar and bulk actions

The sidebar has All, Inbox, Outbox, Important, Spam, Deleted, your Labels and the statuses (Awaiting review, Approved, Rejected, Escalated, Processing, Failed), each with a count. Use the checkboxes, Select all and the bulk bar to label, star, mark spam, delete, restore or change the status of many emails; the star marks an email as important. Lists show 10 emails per page, can be sorted, and the mailbox filter shows one account. Deleted emails can be restored.

### 14. Scenarios, priority and badges

Scenarios call your own API (for example an order lookup) and give the agent real data; test one before saving. Priority rules and levels (Low to Critical) score each email by keywords, new senders, repeats and attachments, and the result shows as a badge. In Settings → Badges choose which badges appear in the list, and in Labels choose which labels are visible.

### 15. Usage, privacy and safety

Usage shows tokens and cost against your monthly budget. Emails are masked (emails, phones, IBANs) before they reach a model. Suspicious emails that try to command the agent are flagged and never sent automatically, and the agent can only use a fixed list of safe tools. Privacy at the bottom of the page explains how data is handled.

### 16. How the agent decides

For every new email: 1) Ignore filters are checked first: sender domain, then ignored keywords. 2) If you set accepted domains or keywords, the email must match them. A filtered email gets no draft and waits for a person (see Activity). 3) Legal and payment topics always go to a person. 4) The agent reads the email together with your General prompt and may answer only with facts from the knowledge base, data sources, scenarios, order data or an instruction you typed. A default reply template only sets the style and is not a source of facts. If no fact is found, it sends a holding reply or hands over to a person, as set in Reply rules. 5) The reply is sent after 10 seconds unless you press Stop. Filters are strict rules; the General prompt is guidance for the AI, so put must-have rules into filters. An instruction you type when you regenerate a reply skips the filters.

### 17. Reset the app

Settings → Account → Reset app (at the bottom). It deletes all emails, drafts, the outbox, labels, tones, instructions, data sources, scenarios, priority and badge settings, the General prompt and filters, agent rules and usage logs, then brings back the default tones and priority levels. The connected mailbox stays. A confirmation dialog asks first; afterwards press Fetch to load your emails again.

## Troubleshooting

| What you see | Likely cause | What to do |
| --- | --- | --- |
| The draft is only "we will reply by email" (a Fallback reply notice) | No data source matched the email, or the draft contained values that are not in your data, or it was written in another alphabet than the email | Open the email, read Sources used and the steps. Add the missing facts to a data source, or add the words the customer uses to the source text. Regenerate. |
| Draft in the wrong language (for example Russian for an English email) | The model followed the sender's name or ignored the reply language | Set the reply language in General prompt, use a larger model in Settings → Models, press Regenerate. The app already replaces a draft in the wrong alphabet with the holding reply. |
| Replies to English emails start with a Czech or German greeting or are written in that language | A small model followed Czech or German words in the data or the sender name | The prompt now repeats the reply language at the end. A draft written entirely in another language is replaced by the holding reply, and a foreign opener ("Dobrý den") is changed to the reply language. Use a larger model, or set the reply language in General prompt. |
| The agent invents an answer for a question that is not in the data | An enabled Reply text, or an instruction typed by the reviewer in the Compose or Reply dialog, counts as data and can make the agent answer although no source matched | Keep the Prompt for behaviour (it never counts as data). Use Reply text only for facts the agent may state (for example "returns are accepted for 30 days") and switch it off when it is not needed. |
| A question in other words or another language gets the holding reply although the answer is in my data | Word search cannot match synonyms or other languages | Set `EMBEDDING_MODEL` (Ollama: `ollama pull bge-m3`), restart `make dev`, then run `make eval-retrieval` and set `RETRIEVAL_MIN_VECTOR_SCORE` to the suggested value. Under Sources used the step shows `hybrid` when meaning search worked and `words` when it did not. |
| Settings → Models shows the embedding model as "Not installed on the provider" | `EMBEDDING_MODEL` is set but the model is not pulled | Run `ollama pull bge-m3`, press Refresh the list. Until then the agent searches by words only. |
| The agent answers from a source that has nothing to do with the question | The meaning-score minimum is too low for your embedding model | Run `make eval-retrieval`, raise `RETRIEVAL_MIN_VECTOR_SCORE` to the suggested value. |
| The agent does not know something that is on my website | The page was longer than the limits, the fact is on another page or in another language, or the page needs a browser to show it | Open the source in Data sources and read its text. Add the other page or language (for example `/cs`) as its own source, or paste the missing text into the source. Remember the limits: 1.5 MB per page, 4 linked pages, only the best matching passages (4 of about 900 characters per source) for each reply. |
| The reply says "we", "our company" or is signed "Customer Care", but you are one person | The agent writes as a support team by default | In Settings → General prompt say who is writing (one person, first person) and fill the Sign-off field; see the example in "Recommended first setup". |
| The sign-off is in the wrong language or says "Customer Care" | The sign-off setting is empty | Write the sign-off in Settings → General prompt. |
| The agent answers things it should leave to a person | The General prompt is too open | Say what it may answer. For strict rules use the filters (keywords and sender domains), which are always applied. |
| An email gets no draft | A filter ignored it, or it is about a legal or payment topic | Check Settings → Activity for the reason. |
| No new emails appear | The mailbox is not connected, or the fetch has not run yet | Check the "Connected" indicator, press Fetch, wait up to 30 seconds. |
| Auto reply did not send | The email is flagged "Suspicious instructions", is legal or payment, the 10 second window was stopped, or the Auto reply switch is off | Open the email and its Activity row; send it by hand if it is fine. |
| The agent wrote a link, address, phone number or skill that is not on my site | Settings → General prompt → "Never invent details" is off, or the prompt only reduces it. With it on, the prompt forbids inventing such details and the output check removes links, email addresses, phone numbers and "experience with X" claims that are not in the data or the email; if only such sentences were in the draft you get the holding reply | Add the missing fact or link to a data source (or an enabled Reply text) and run the email again. |
| The agent says it cannot give a link that is on my website (CV, GitHub) | A website source added before p97 was stored without link addresses | Remove the website source and add its address again. Links are now stored next to their text, and links in the menu or footer (LinkedIn, GitHub, blog) are listed at the end under "Links:". |
| I want to check what the agent can see in a source | The editor shows the stored text | Settings → Data sources → pencil icon → type in "Find in text"; Next and Previous jump between matches. |
| A rating window appears while I work | The feedback window opens 10 minutes after you start the app and every 10 minutes after "Show later", but never while a reply is being written or another dialog is open | Tick "Never show me again" and close it. Submit opens your email app with the rating and comments ready. |
| A badge or label was not applied | The instruction has no trigger word in the email, or no badge is chosen | Open Settings → Instructions and check the trigger words and the badge. Labels can also be set by hand on the email. |
| Drafts stay on "Working" for a long time | The local model is loading or too slow | Wait for the first reply (a model loads once), or choose a smaller model in Settings → Models. |
| A change in the backend code has no effect | The backend was not restarted | Stop and start `make dev`. |

## How the agent finds data

Every data source is split into passages of about 900 characters (Excel and CSV files are split by rows with the header kept on each passage). For each email the agent:

1. scores every passage by words: rare words count more than common ones, a word and its endings match ("project", "projects"), and a passage counts only if at least two of the email's words, or one rare word that is most of what the email asks, are in that passage;
2. if `EMBEDDING_MODEL` is set, also scores every passage by meaning, so a question in another language or in other words still finds the passage;
3. merges both rankings (reciprocal rank fusion) and keeps up to 4 passages that pass the gate: enough shared words, or a meaning score of at least `RETRIEVAL_MIN_VECTOR_SCORE`;
4. uses no data when nothing passes, and then sends the holding reply (see Reply rules) instead of inventing an answer.

Customer and order tables (columns such as customer, email, order) are not searched by words: the agent shows only the rows of the sender or of the order number written in the email.

The embedding model is shown, but not changed, in Settings → Models, because the passage index is built for one model; change it in `backend/.env`. Passages are indexed on the first email after you add or edit a source. Meaning search needs one extra model: `ollama pull bge-m3` and `EMBEDDING_MODEL=bge-m3` in `backend/.env` (OpenAI: `text-embedding-3-small`). If the embedding model is missing or fails, the agent falls back to word search and the step under Sources used shows the mode (words or hybrid).

The minimum meaning score depends on the model. Run `make eval-retrieval` in `backend/` to measure recall and off-topic false answers on the golden questions in `backend/eval/retrieval/golden.json` (English, Czech, Ukrainian, German; answerable and unanswerable). It prints the highest off-topic score, the lowest answerable score and a suggested `RETRIEVAL_MIN_VECTOR_SCORE`. Add your own questions to the file to measure your own data.
