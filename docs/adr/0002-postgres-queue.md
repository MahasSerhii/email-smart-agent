# 0002 Postgres job queue

Runs are rows in a table claimed with `FOR UPDATE SKIP LOCKED`. `AGENT_MODE=inline` works them inside the API; `separate` uses `python -m email_agent.worker`. One database serves emails, drafts, outbox, audit steps, usage and the queue, so there is no Redis to run.
