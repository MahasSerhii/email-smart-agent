export const GMAIL_APP_PASSWORDS_URL = 'https://myaccount.google.com/apppasswords'
export const GMAIL_IMAP_SETTINGS_URL = 'https://mail.google.com/mail/u/0/#settings/fwdandpop'

export const SECRETS_KEY_COMMAND =
  'uv run python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"'

export const GMAIL_ENV_LINES = [
  'SECRETS_KEY=<the key printed above>',
  'GMAIL_IMAP_USER=you@gmail.com',
  'GMAIL_IMAP_APP_PASSWORD=abcd efgh ijkl mnop',
]

export const RESTART_COMMAND = 'make dev'
