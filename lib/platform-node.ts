import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
let db: DatabaseSync | undefined;
function database(initial: unknown) {
  if (db) return db;
  const directory =
    process.env.BANJIR_DATA_DIR || path.join(process.cwd(), "data");
  fs.mkdirSync(directory, { recursive: true });
  db = new DatabaseSync(path.join(directory, "banjiralert.sqlite"));
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY CHECK(id=1),payload TEXT NOT NULL)",
  );
  db.prepare("INSERT OR IGNORE INTO state VALUES(1,?)").run(
    JSON.stringify(initial),
  );
  return db;
}
export const config = (key: string) => process.env[key];
export async function readState<S>(initial: S): Promise<S> {
  return JSON.parse(
    (
      database(initial)
        .prepare("SELECT payload FROM state WHERE id=1")
        .get() as { payload: string }
    ).payload,
  );
}
export async function writeState<S, T>(
  initial: S,
  fn: (s: S) => T,
): Promise<T> {
  const conn = database(initial);
  conn.exec("BEGIN IMMEDIATE");
  try {
    const state: S = JSON.parse(
      (
        conn.prepare("SELECT payload FROM state WHERE id=1").get() as {
          payload: string;
        }
      ).payload,
    );
    const result = fn(state);
    conn
      .prepare("UPDATE state SET payload=? WHERE id=1")
      .run(JSON.stringify(state));
    conn.exec("COMMIT");
    return result;
  } catch (error) {
    conn.exec("ROLLBACK");
    throw error;
  }
}
