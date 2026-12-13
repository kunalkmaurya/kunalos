-- Add Kanban status column to todos while keeping is_done synchronized.

ALTER TABLE todos
  ADD COLUMN status text NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo', 'in_progress', 'done'));

UPDATE todos
SET status = CASE WHEN is_done THEN 'done' ELSE 'todo' END;

CREATE INDEX todos_owner_status_idx
  ON todos (owner_id, status, priority, created_at DESC);
