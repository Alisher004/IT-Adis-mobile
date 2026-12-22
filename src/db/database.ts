import * as SQLite from 'expo-sqlite';

const DB_NAME = 'tests.db';

const SCHEMA_VERSION = 1;
 
const SCHEMA_V1 = `
BEGIN;
CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY NOT NULL,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
  created_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tests (
  id            TEXT PRIMARY KEY NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  passing_score INTEGER NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 0 AND 100),
  created_by    TEXT NOT NULL REFERENCES users(id),
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS questions (
  id       TEXT PRIMARY KEY NOT NULL,
  test_id  TEXT NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  text     TEXT NOT NULL,
  type     TEXT NOT NULL CHECK (type IN ('single', 'multiple')),
  points   INTEGER NOT NULL CHECK (points > 0)
);
CREATE TABLE IF NOT EXISTS options (
  id          TEXT PRIMARY KEY NOT NULL,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  text        TEXT NOT NULL,
  is_correct  INTEGER NOT NULL CHECK (is_correct IN (0, 1))
);
CREATE TABLE IF NOT EXISTS attempts (
  id            TEXT PRIMARY KEY NOT NULL,
  test_id       TEXT NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  user_id       TEXT NOT NULL REFERENCES users(id),
  started_at    TEXT NOT NULL,
  submitted_at  TEXT,
  earned_points INTEGER,
  total_points  INTEGER,
  percent       REAL,
  passed        INTEGER
);
CREATE TABLE IF NOT EXISTS attempt_answers (
  attempt_id           TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id          TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option_ids  TEXT NOT NULL,
  PRIMARY KEY (attempt_id, question_id)
);
CREATE INDEX IF NOT EXISTS idx_questions_test ON questions(test_id, position);
CREATE INDEX IF NOT EXISTS idx_options_question ON options(question_id, position);
CREATE INDEX IF NOT EXISTS idx_attempts_user_test ON attempts(user_id, test_id, started_at);
COMMIT;
`;

let instance: SQLite.SQLiteDatabase | null = null;

/** Открывает базу один раз и применяет миграции по PRAGMA user_version. */
export function getDb(): SQLite.SQLiteDatabase {
  if (instance) return instance;

  const db = SQLite.openDatabaseSync(DB_NAME);
  db.execSync('PRAGMA foreign_keys = ON;');

  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version;');
  const current = row?.user_version ?? 0;
  if (current < SCHEMA_VERSION) {
    db.execSync(SCHEMA_V1);
    db.execSync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  }

  instance = db;
  return db;
}

/** Выполняет fn атомарно: либо все записи применяются, либо ни одна. */
export function transaction<T>(fn: () => T): T {
  const db = getDb();
  db.execSync('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.execSync('COMMIT;');
    return result;
  } catch (error) {
    db.execSync('ROLLBACK;');
    throw error;
  }
}
