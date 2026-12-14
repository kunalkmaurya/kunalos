CREATE TABLE goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES goals(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 160),
  description text CHECK (description IS NULL OR length(description) <= 2000),
  horizon text NOT NULL CHECK (horizon IN ('ten_year','five_year','two_year','one_year','month','week')),
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','paused','completed')),
  target_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX goals_owner_horizon_idx ON goals(owner_id, horizon, created_at DESC);
CREATE INDEX goals_parent_idx ON goals(parent_id);
CREATE TRIGGER goals_updated_at BEFORE UPDATE ON goals
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
