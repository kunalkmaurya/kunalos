-- Learning Tracker P1 schema additions:
-- Goals, topic priority & review dates, topic tasks, owner-scoped tags, and bookmarks.

ALTER TABLE subjects
  ADD COLUMN goal text CHECK (goal IS NULL OR length(goal) <= 500),
  ADD COLUMN target_date date;

ALTER TABLE topics
  ADD COLUMN priority text NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low', 'normal', 'high')),
  ADD COLUMN review_at timestamptz;

CREATE INDEX topics_review_due_idx ON topics (review_at, id)
  WHERE review_at IS NOT NULL;

CREATE TABLE topic_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 240),
  is_done boolean NOT NULL DEFAULT false,
  position integer NOT NULL CHECK (position >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX topic_tasks_order_idx ON topic_tasks (topic_id, position, id);

CREATE TRIGGER topic_tasks_updated_at BEFORE UPDATE ON topic_tasks
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 48),
  normalized_name text GENERATED ALWAYS AS (lower(btrim(name))) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, normalized_name)
);

CREATE TRIGGER tags_updated_at BEFORE UPDATE ON tags
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE topic_tags (
  topic_id uuid NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (topic_id, tag_id)
);

CREATE INDEX topic_tags_tag_idx ON topic_tags (tag_id, topic_id);

CREATE TABLE subject_bookmarks (
  owner_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, subject_id)
);

CREATE TABLE topic_bookmarks (
  owner_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, topic_id)
);
