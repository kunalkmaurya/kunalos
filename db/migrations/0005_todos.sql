-- Standalone personal todos for the Todo Management workspace.

CREATE TABLE todos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 240),
  is_done boolean NOT NULL DEFAULT false,
  priority text NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low', 'normal', 'high')),
  due_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX todos_owner_done_idx
  ON todos (owner_id, is_done, priority, created_at DESC);

CREATE TRIGGER todos_updated_at BEFORE UPDATE ON todos
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
