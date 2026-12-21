import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { runMigrations } from "./migrations";

let dbInstance: DatabaseSync | null = null;

export function resolveDbPath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) {
    if (configured === ":memory:") {
      return ":memory:";
    }
    return path.isAbsolute(configured)
      ? configured
      : path.join(process.cwd(), configured);
  }
  return path.join(process.cwd(), "data", "groupproof.db");
}

/**
 * Returns a singleton SQLite database connection with versioned transactional migrations applied.
 */
export function getDatabase(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveDbPath();
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  runMigrations(db, dbPath);

  dbInstance = db;
  return db;
}

export function getAppliedMigrations(): {
  version: number;
  name: string;
  ownership: string;
  appliedAt: string;
}[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      "SELECT version, name, ownership, applied_at FROM schema_migrations ORDER BY version ASC"
    )
    .all() as {
    version: number;
    name: string;
    ownership: string;
    applied_at: string;
  }[];
  return rows.map((r) => ({
    version: Number(r.version),
    name: r.name,
    ownership: r.ownership,
    appliedAt: r.applied_at,
  }));
}

/**
 * Allows tests to reset the database singleton (e.g. when pointing DATABASE_PATH to :memory: or a temp file).
 */
export function resetDatabaseForTests(): void {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore close errors during test teardown
    }
    dbInstance = null;
  }
}
