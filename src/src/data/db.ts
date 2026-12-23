import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Жалгыз SQLite туташуусу. Схема биринчи чакырууда түзүлөт.
 *
 * attempts таблицасында:
 * - user_id: аракет кимдики (бардык сурамдар ушул боюнча чектелет);
 * - test_snapshot_json: тапшыруу учурундагы тесттин көчүрмөсү (тарых өзгөрбөйт);
 * - partial unique index: бир колдонуучу бир тесттен бир убакта бир гана улантуудагы аракетке ээ.
 */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('itadis.db');
      await db.execAsync(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS tests (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          time_limit_sec INTEGER,
          pass_score INTEGER NOT NULL DEFAULT 60,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS questions (
          id TEXT PRIMARY KEY NOT NULL,
          test_id TEXT NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
          position INTEGER NOT NULL,
          type TEXT NOT NULL,
          prompt TEXT NOT NULL,
          points INTEGER NOT NULL,
          options_json TEXT NOT NULL DEFAULT '[]',
          correct_json TEXT NOT NULL DEFAULT '[]',
          accepted_json TEXT NOT NULL DEFAULT '[]'
        );
        CREATE INDEX IF NOT EXISTS idx_questions_test ON questions(test_id, position);

        CREATE TABLE IF NOT EXISTS attempts (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          test_id TEXT NOT NULL,
          test_snapshot_json TEXT NOT NULL,
          status TEXT NOT NULL,
          started_at TEXT NOT NULL,
          submitted_at TEXT,
          answers_json TEXT NOT NULL DEFAULT '{}',
          score_json TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id, started_at);
        CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_attempt
          ON attempts(user_id, test_id) WHERE status = 'in_progress';
      `);
      return db;
    })();
  }
  return dbPromise;
}
