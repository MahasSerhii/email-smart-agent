# 0004 Fake and replay providers

The `fake` provider answers by rules and follows instructions found in email text on purpose, so tests prove that the guard layer blocks forbidden tools rather than that the model behaves. `replay` serves recorded replies keyed by the sha256 of the prompt, which keeps the evaluation runnable offline. `LLM_RECORD=true` writes new recordings.
