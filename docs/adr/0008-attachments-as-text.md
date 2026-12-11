# 0008 Attachments become text when they are added

An attachment is read once, when it is added, and only its extracted text is stored. The original file is not kept. This keeps the database small, keeps recordings valid (an email without attachments builds the same prompt as before) and means the agent never opens a file during a run.

PDF and DOCX are read with libraries, text formats are decoded, images go to a vision model through `LlmProvider.describe_image` and are metered like any chat call. The text is masked for personal data, treated as untrusted and scanned for prompt injection together with the email. The cost is that a re-run cannot read a file with a better model; the person adds the file again.
