# 0009 Mailbox connections use IMAP with an app password

A mailbox can be connected to a real account over IMAP. IMAP works with Gmail, Outlook, Seznam and any other provider without a registered OAuth application. The password is encrypted with a key from `SECRETS_KEY`, is write-only in the API and is not logged. Without the key the feature answers `MAIL_NOT_CONFIGURED`.

The connection reads mail (`BODY.PEEK`, read-only select) and appends approved replies to the Drafts folder. It never sends. A user-supplied host is a server-side request, so hosts that resolve to private, loopback or link-local addresses are refused (`utils/host_guard.py`) unless `ALLOW_PRIVATE_MAIL_HOSTS=true` is set for local testing.

Gmail OAuth would give one-click sign-in but needs a Google Cloud project and redirect setup owned by the operator. It can be added as a second connection type later.
