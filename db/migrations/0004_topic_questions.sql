CREATE TABLE topic_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  question text NOT NULL CHECK (length(btrim(question)) BETWEEN 1 AND 500),
  answer text NOT NULL DEFAULT '' CHECK (length(answer) <= 4000),
  difficulty text NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  is_mastered boolean NOT NULL DEFAULT false,
  position integer NOT NULL CHECK (position >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX topic_questions_order_idx ON topic_questions (topic_id, position, id);

CREATE TRIGGER topic_questions_updated_at BEFORE UPDATE ON topic_questions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
