-- One user-defined category per standalone todo. Existing tasks stay visible.
ALTER TABLE todos ADD COLUMN category text NOT NULL DEFAULT 'General'
  CHECK (length(btrim(category)) BETWEEN 1 AND 80);

CREATE INDEX todos_owner_category_idx ON todos (owner_id, lower(category));
