# 0012 Data sources are searched by passages, with optional meaning search

A source used to be one text. Two words of an email found anywhere in a long page made the whole source count as data, and the model got the start of the page. For a large website the agent then answered from a generic intro, or invented the rest, instead of sending the holding reply.

Each source is now split into passages of about 900 characters (tables by rows, header kept). A passage counts as data only if enough rare words of the email are inside that passage, or, when `EMBEDDING_MODEL` is set, its meaning score reaches `RETRIEVAL_MIN_VECTOR_SCORE`. The word ranking and the meaning ranking are merged by reciprocal rank fusion, and up to four passages per source reach the prompt. With no passing passage the grounding rule applies and the agent sends the holding reply.

Customer and order tables are not indexed. They keep the exact lookup by sender and order number, because a similar row of another customer must never be shown.

Vectors are stored as `real[]` and compared in Python. At the limit of 50 sources of 20,000 characters this is about 1,500 passages, so the plain Postgres image is enough and no pgvector extension is needed. If the source count grows, move the comparison into pgvector.

If the embedding model is missing or fails, the agent falls back to word search, and the step under Sources used shows the mode (`words` or `hybrid`). Settings → Models shows the connected embedding model and its status; the model itself is set in `.env` because the index is built for one model.

The meaning-score minimum depends on the model. `make eval-retrieval` measures recall and off-topic false answers on golden questions in four languages and suggests a value. Words only gave 53% recall and 0% false answers on the first golden set; meaning search has not been measured yet.
