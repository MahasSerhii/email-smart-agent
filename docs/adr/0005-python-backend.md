# 0005 Python backend

The first version of this backend was written in TypeScript and replaced with FastAPI, Pydantic and psycopg 3. Reasons: the agent and evaluation code fit Python tooling, and the author wants the code-review scanner to cover Python. The architecture, endpoints and evaluation set stayed. The frontend keeps its generated client: backend `export_openapi` writes `openapi.json`, `npm run generate:types` builds types and zod schemas.

Typing rules: mypy strict, no `Any`, no `cast`, enforced by ruff.
