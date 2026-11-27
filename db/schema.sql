CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('player', 'master')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS quizzes (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  archived_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS one_current_quiz ON quizzes ((true)) WHERE archived_at IS NULL;

CREATE TABLE IF NOT EXISTS questions (
  id BIGSERIAL PRIMARY KEY,
  quiz_id BIGINT NOT NULL REFERENCES quizzes(id),
  prompt TEXT NOT NULL,
  options JSONB NOT NULL CHECK (jsonb_array_length(options) = 4),
  correct_index INT NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  marks INT NOT NULL CHECK (marks BETWEEN 1 AND 10000),
  duration INT NOT NULL CHECK (duration BETWEEN 5 AND 3600),
  scripture_reference TEXT NOT NULL DEFAULT '',
  wrong_penalty INT NOT NULL DEFAULT 1 CHECK (wrong_penalty BETWEEN 0 AND 10000)
);

CREATE TABLE IF NOT EXISTS activations (
  id BIGSERIAL PRIMARY KEY,
  question_id BIGINT NOT NULL UNIQUE REFERENCES questions(id),
  quiz_id BIGINT NOT NULL REFERENCES quizzes(id),
  started_at TIMESTAMPTZ NOT NULL,
  deadline TIMESTAMPTZ NOT NULL,
  closed_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_question ON activations(quiz_id) WHERE closed_at IS NULL;
CREATE INDEX IF NOT EXISTS activations_quiz_deadline_idx ON activations(quiz_id, deadline);

CREATE TABLE IF NOT EXISTS answers (
  id BIGSERIAL PRIMARY KEY,
  activation_id BIGINT NOT NULL REFERENCES activations(id),
  user_id BIGINT NOT NULL REFERENCES users(id),
  option_index INT NOT NULL CHECK (option_index BETWEEN 0 AND 3),
  submitted_at TIMESTAMPTZ NOT NULL,
  response_ms BIGINT NOT NULL CHECK (response_ms >= 0),
  points INT NOT NULL,
  UNIQUE (activation_id, user_id),
  CONSTRAINT answers_points_range_check CHECK (points BETWEEN -10000 AND 10000)
);
CREATE INDEX IF NOT EXISTS answers_user_idx ON answers(user_id);

CREATE TABLE IF NOT EXISTS auth_attempts (
  key TEXT PRIMARY KEY,
  attempts INT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_attempts_window_idx ON auth_attempts(window_start);

CREATE TABLE IF NOT EXISTS schema_migrations (
  filename TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

INSERT INTO quizzes(title) SELECT 'CASA Bible Quiz' WHERE NOT EXISTS (SELECT 1 FROM quizzes WHERE archived_at IS NULL);
