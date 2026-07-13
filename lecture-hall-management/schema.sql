-- LHMS PostgreSQL schema
-- Login credentials + all application data migrated from in-memory state.

CREATE TABLE IF NOT EXISTS users (
  id              VARCHAR(64) PRIMARY KEY,
  name            VARCHAR(255) NOT NULL,
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  password_salt   VARCHAR(255) NOT NULL,
  role            VARCHAR(32) NOT NULL,
  department      VARCHAR(255),
  phone           VARCHAR(64),
  student_id      VARCHAR(64),
  level           VARCHAR(32),
  program         VARCHAR(255),
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until    BIGINT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lecture_halls (
  id              VARCHAR(64) PRIMARY KEY,
  name            VARCHAR(255) NOT NULL,
  building        VARCHAR(255) NOT NULL,
  capacity        INTEGER NOT NULL,
  type            VARCHAR(64) NOT NULL,
  facilities      JSONB NOT NULL DEFAULT '[]',
  status          VARCHAR(32) NOT NULL,
  current_course  VARCHAR(255),
  current_lecturer VARCHAR(255),
  occupied_at     TIMESTAMPTZ,
  ends_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS schedules (
  id               VARCHAR(64) PRIMARY KEY,
  course_code      VARCHAR(64) NOT NULL,
  course_name      VARCHAR(255) NOT NULL,
  lecturer         VARCHAR(255) NOT NULL,
  expected_students INTEGER NOT NULL,
  day              VARCHAR(32) NOT NULL,
  time_slot        VARCHAR(32) NOT NULL,
  hall_id          VARCHAR(64) NOT NULL REFERENCES lecture_halls(id),
  status           VARCHAR(32) NOT NULL,
  confirmed_occupied BOOLEAN NOT NULL DEFAULT FALSE,
  reminded_at      TIMESTAMPTZ,
  created_by       VARCHAR(255),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pending_approvals (
  id            VARCHAR(64) PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  student_id    VARCHAR(64),
  department    VARCHAR(255),
  level         VARCHAR(32),
  program       VARCHAR(255),
  phone         VARCHAR(64),
  email         VARCHAR(255),
  password_hash VARCHAR(255),
  password_salt VARCHAR(255),
  status        VARCHAR(32) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id        VARCHAR(64) PRIMARY KEY,
  title     VARCHAR(255) NOT NULL,
  message   TEXT NOT NULL,
  time      VARCHAR(64) NOT NULL,
  type      VARCHAR(32) NOT NULL,
  sound     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sms_logs (
  id        VARCHAR(64) PRIMARY KEY,
  recipient VARCHAR(255) NOT NULL,
  message   TEXT NOT NULL,
  status    VARCHAR(32) NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id        VARCHAR(64) PRIMARY KEY,
  user_name VARCHAR(255) NOT NULL,
  action    TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_schedules_hall ON schedules(hall_id);
CREATE INDEX IF NOT EXISTS idx_pending_email ON pending_approvals(email);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
