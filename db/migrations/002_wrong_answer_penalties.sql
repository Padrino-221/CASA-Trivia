-- Existing questions and scores retain their original scoring rules.
ALTER TABLE questions ADD COLUMN IF NOT EXISTS wrong_penalty INT NOT NULL DEFAULT 0 CHECK (wrong_penalty BETWEEN 0 AND 10000);
ALTER TABLE answers DROP CONSTRAINT IF EXISTS answers_points_check;
ALTER TABLE answers DROP CONSTRAINT IF EXISTS answers_points_range_check;
ALTER TABLE answers ADD CONSTRAINT answers_points_range_check CHECK (points BETWEEN -10000 AND 10000);
