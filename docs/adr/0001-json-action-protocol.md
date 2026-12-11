# 0001 JSON action protocol

The model replies with one JSON object per step: `{"action":"tool", ...}` or `{"action":"draft", ...}`. Replies are parsed with Pydantic models and tool names are checked against an allowlist. A reply that fails parsing is retried once, then the run fails with a typed error.

Native function calling was rejected because Ollama models differ in support and the protocol must work with the fake and replay providers too.
