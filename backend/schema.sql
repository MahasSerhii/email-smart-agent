CREATE TABLE IF NOT EXISTS emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  source text NOT NULL,
  from_address text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  message_id text,
  language text,
  category text,
  urgency text,
  injection_suspected boolean NOT NULL DEFAULT false,
  received_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emails_owner_idx ON emails (owner_id, received_at DESC);

CREATE TABLE IF NOT EXISTS agent_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id uuid NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
  status text NOT NULL,
  tone text NOT NULL,
  instruction text,
  total_tokens integer NOT NULL DEFAULT 0,
  cost_usd double precision NOT NULL DEFAULT 0,
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS agent_runs_email_idx ON agent_runs (email_id, created_at DESC);
CREATE INDEX IF NOT EXISTS agent_runs_queue_idx ON agent_runs (created_at) WHERE status = 'queued';

CREATE TABLE IF NOT EXISTS run_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  seq integer NOT NULL,
  type text NOT NULL,
  name text NOT NULL,
  status text NOT NULL,
  input jsonb NOT NULL DEFAULT '{}',
  output jsonb NOT NULL DEFAULT '{}',
  tokens integer NOT NULL DEFAULT 0,
  duration_ms integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (run_id, seq)
);

CREATE TABLE IF NOT EXISTS drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  subject text NOT NULL,
  body text NOT NULL,
  original_body text NOT NULL,
  status text NOT NULL,
  reject_reason text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS drafts_run_idx ON drafts (run_id);

CREATE TABLE IF NOT EXISTS outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id uuid NOT NULL REFERENCES drafts(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  to_address text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX IF NOT EXISTS outbox_owner_idx ON outbox (owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid REFERENCES agent_runs(id) ON DELETE CASCADE,
  actor text NOT NULL,
  action text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_run_idx ON audit_log (run_id, created_at);

CREATE TABLE IF NOT EXISTS kb_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  content text NOT NULL,
  tsv tsvector GENERATED ALWAYS AS (
    to_tsvector('english', title || ' ' || content)
  ) STORED
);
CREATE INDEX IF NOT EXISTS kb_articles_tsv_idx ON kb_articles USING gin (tsv);

CREATE TABLE IF NOT EXISTS llm_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  model text NOT NULL,
  tokens_in integer NOT NULL,
  tokens_out integer NOT NULL,
  cost_usd double precision NOT NULL,
  latency_ms integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS llm_usage_created_idx ON llm_usage (created_at);

CREATE TABLE IF NOT EXISTS reply_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  kind text NOT NULL,
  name text NOT NULL,
  content text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS reply_templates_owner_idx ON reply_templates (owner_id, kind, created_at);

CREATE TABLE IF NOT EXISTS mailboxes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  default_tone_id uuid REFERENCES reply_templates(id) ON DELETE SET NULL,
  default_instruction_id uuid REFERENCES reply_templates(id) ON DELETE SET NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS mailboxes_owner_idx ON mailboxes (owner_id, created_at);

CREATE TABLE IF NOT EXISTS seeded_owners (
  owner_id uuid PRIMARY KEY,
  seeded_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE reply_templates ADD COLUMN IF NOT EXISTS is_default boolean NOT NULL DEFAULT false;
ALTER TABLE emails ADD COLUMN IF NOT EXISTS mailbox_id uuid REFERENCES mailboxes(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS emails_mailbox_idx ON emails (mailbox_id);
ALTER TABLE agent_runs ADD COLUMN IF NOT EXISTS tone_guide text NOT NULL DEFAULT '';

ALTER TABLE emails ADD COLUMN IF NOT EXISTS trashed_at timestamptz;
ALTER TABLE emails ADD COLUMN IF NOT EXISTS starred boolean NOT NULL DEFAULT false;
ALTER TABLE emails ADD COLUMN IF NOT EXISTS spam boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS emails_trash_idx ON emails (owner_id, trashed_at);

CREATE TABLE IF NOT EXISTS labels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  color text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS labels_owner_idx ON labels (owner_id, created_at);

CREATE TABLE IF NOT EXISTS email_labels (
  email_id uuid NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
  label_id uuid NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
  PRIMARY KEY (email_id, label_id)
);
CREATE INDEX IF NOT EXISTS email_labels_label_idx ON email_labels (label_id);

CREATE TABLE IF NOT EXISTS email_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id uuid NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz
);
CREATE INDEX IF NOT EXISTS email_comments_email_idx ON email_comments (email_id, created_at);

CREATE TABLE IF NOT EXISTS email_translations (
  email_id uuid NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
  language text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (email_id, language)
);

CREATE TABLE IF NOT EXISTS attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id uuid NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  filename text NOT NULL,
  content_type text NOT NULL,
  kind text NOT NULL,
  size_bytes integer NOT NULL,
  extracted_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS attachments_email_idx ON attachments (email_id, created_at);

CREATE TABLE IF NOT EXISTS mailbox_connections (
  mailbox_id uuid PRIMARY KEY REFERENCES mailboxes(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  provider text NOT NULL,
  host text NOT NULL,
  port integer NOT NULL,
  username text NOT NULL,
  password_enc text NOT NULL,
  folder text NOT NULL,
  drafts_folder text NOT NULL,
  uid_validity bigint,
  last_uid bigint NOT NULL DEFAULT 0,
  last_synced_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS mailbox_connections_owner_idx ON mailbox_connections (owner_id);

CREATE TABLE IF NOT EXISTS api_scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  kind text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  url text NOT NULL,
  auth_header text,
  auth_secret_enc text,
  categories text[] NOT NULL DEFAULT '{}',
  urgencies text[] NOT NULL DEFAULT '{}',
  languages text[] NOT NULL DEFAULT '{}',
  mailbox_id uuid REFERENCES mailboxes(id) ON DELETE SET NULL,
  keyword text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS api_scenarios_owner_idx ON api_scenarios (owner_id, created_at);

ALTER TABLE agent_runs ADD COLUMN IF NOT EXISTS reference_urls text[] NOT NULL DEFAULT '{}';

ALTER TABLE emails ADD COLUMN IF NOT EXISTS thread_status text NOT NULL DEFAULT 'open';
ALTER TABLE emails ADD COLUMN IF NOT EXISTS status_override text;
ALTER TABLE outbox ALTER COLUMN draft_id DROP NOT NULL;

CREATE TABLE IF NOT EXISTS app_settings (
  key text PRIMARY KEY,
  value text NOT NULL
);

CREATE TABLE IF NOT EXISTS priority_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  kind text NOT NULL,
  name text NOT NULL,
  score integer NOT NULL,
  keywords text[] NOT NULL DEFAULT '{}',
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS priority_rules_owner_idx ON priority_rules (owner_id, created_at);

CREATE TABLE IF NOT EXISTS priority_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  color text NOT NULL,
  min_score integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS priority_levels_owner_idx ON priority_levels (owner_id, min_score);

CREATE TABLE IF NOT EXISTS priority_seeded (
  owner_id uuid PRIMARY KEY,
  seeded_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE priority_seeded ADD COLUMN IF NOT EXISTS seed_version int NOT NULL DEFAULT 1;
ALTER TABLE priority_seeded ALTER COLUMN seed_version SET DEFAULT 4;
INSERT INTO priority_levels (owner_id, name, color, min_score)
  SELECT owner_id, 'Normal', 'blue', 10 FROM priority_seeded WHERE seed_version < 2;
INSERT INTO priority_rules (owner_id, kind, name, score, keywords, enabled)
  SELECT owner_id, 'keywords', 'Order or payment words', 15,
         ARRAY['order', 'payment', 'invoice', 'delivery', 'price', 'stock'], true
  FROM priority_seeded WHERE seed_version < 2;
UPDATE priority_seeded SET seed_version = 2 WHERE seed_version < 2;
INSERT INTO priority_rules (owner_id, kind, name, score, keywords, enabled)
  SELECT owner_id, 'keywords', 'Unhappy customer words', 30,
         ARRAY['unacceptable', 'disappointed', 'damaged', 'broken', 'terrible', 'angry',
               'defekt', 'beschädigt', 'inakzeptabel', 'poškozen', 'nepřijatelné',
               'пошкоджен', 'неприйнятн'], true
  FROM priority_seeded WHERE seed_version < 3;
UPDATE priority_seeded SET seed_version = 3 WHERE seed_version < 3;
UPDATE priority_rules SET name = 'Payment problem words',
    keywords = ARRAY['charged', 'chargeback', 'payment', 'invoice', 'paid twice', 'double charge']
  WHERE name = 'Order or payment words'
    AND keywords = ARRAY['order', 'payment', 'invoice', 'delivery', 'price', 'stock'];
UPDATE priority_seeded SET seed_version = 4 WHERE seed_version < 4;

ALTER TABLE outbox ADD COLUMN IF NOT EXISTS email_id uuid REFERENCES emails(id) ON DELETE SET NULL;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS send_at timestamptz;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS claimed_at timestamptz;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS failed_at timestamptz;
ALTER TABLE outbox ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'manual';
CREATE INDEX IF NOT EXISTS outbox_due_idx ON outbox (send_at) WHERE claimed_at IS NULL AND cancelled_at IS NULL;

CREATE TABLE IF NOT EXISTS data_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  filename text NOT NULL,
  content_type text NOT NULL,
  kind text NOT NULL,
  size_bytes integer NOT NULL,
  extracted_text text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  tsv tsvector GENERATED ALWAYS AS (
    to_tsvector('simple', name || ' ' || extracted_text)
  ) STORED
);
CREATE INDEX IF NOT EXISTS data_sources_owner_idx ON data_sources (owner_id, created_at);
CREATE INDEX IF NOT EXISTS data_sources_tsv_idx ON data_sources USING gin (tsv);

ALTER TABLE data_sources ADD COLUMN IF NOT EXISTS indexed_hash text;
ALTER TABLE reply_templates ADD COLUMN IF NOT EXISTS reply_text text NOT NULL DEFAULT '';
ALTER TABLE reply_templates ADD COLUMN IF NOT EXISTS reply_text_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE agent_runs ADD COLUMN IF NOT EXISTS reply_text text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS source_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES data_sources(id) ON DELETE CASCADE,
  position integer NOT NULL,
  text text NOT NULL,
  embedding real[],
  embedding_model text
);
CREATE INDEX IF NOT EXISTS source_chunks_source_idx ON source_chunks (source_id, position);

ALTER TABLE reply_templates ADD COLUMN IF NOT EXISTS triggers text[] NOT NULL DEFAULT '{}';
ALTER TABLE reply_templates ADD COLUMN IF NOT EXISTS source_ids uuid[] NOT NULL DEFAULT '{}';
ALTER TABLE reply_templates ADD COLUMN IF NOT EXISTS tone_id uuid;
ALTER TABLE reply_templates ADD COLUMN IF NOT EXISTS label_id uuid REFERENCES labels(id) ON DELETE SET NULL;
ALTER TABLE agent_runs ADD COLUMN IF NOT EXISTS source_ids uuid[] NOT NULL DEFAULT '{}';
CREATE TABLE IF NOT EXISTS outbox_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  outbox_id uuid NOT NULL REFERENCES outbox(id) ON DELETE CASCADE,
  filename text NOT NULL,
  content_type text NOT NULL,
  data bytea NOT NULL
);
CREATE INDEX IF NOT EXISTS outbox_attachments_idx ON outbox_attachments (outbox_id);
ALTER TABLE agent_runs ADD COLUMN IF NOT EXISTS instruction_source text NOT NULL DEFAULT 'none';

ALTER TABLE labels ADD COLUMN IF NOT EXISTS show_in_sidebar boolean NOT NULL DEFAULT true;
ALTER TABLE labels ADD COLUMN IF NOT EXISTS show_in_list boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS hidden_badges (
  owner_id uuid NOT NULL,
  badge_key text NOT NULL,
  PRIMARY KEY (owner_id, badge_key)
);

UPDATE emails SET category = 'other' WHERE category = 'medical';
DELETE FROM hidden_badges WHERE badge_key = 'category_medical';

ALTER TABLE outbox ADD COLUMN IF NOT EXISTS failure_reason text;
DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS outbox_one_live_per_draft_idx ON outbox (draft_id)
    WHERE draft_id IS NOT NULL AND cancelled_at IS NULL AND failed_at IS NULL;
EXCEPTION WHEN unique_violation THEN NULL;
END $$;

UPDATE reply_templates
  SET content = 'Offer a short call and ask which times suit the customer. Never name specific dates or times.'
  WHERE content = 'Offer a short call and suggest two time slots.';

ALTER TABLE emails ADD COLUMN IF NOT EXISTS thread_key text;
UPDATE emails SET thread_key = COALESCE(NULLIF(btrim(message_id, '<> '), ''), id::text) WHERE thread_key IS NULL;
CREATE INDEX IF NOT EXISTS emails_thread_idx ON emails (owner_id, thread_key, received_at DESC);
