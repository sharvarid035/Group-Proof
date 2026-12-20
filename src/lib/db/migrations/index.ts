import fs from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { migration001InitialSchema } from "./001_initial_schema";
import { migration002AuthRolesInvitations } from "./002_auth_roles_invitations";
import { migration003AcademicClasses } from "./003_academic_classes";
import { tableExists, type Migration } from "./types";

/**
 * Ordered migration registry.
 * Version allocations:
 * - 001..099: Foundation (core)
 * - 100..199: Dev 1 — Contribution Intelligence
 * - 200..299: Dev 2 — Project DNA
 * - 300..399: Dev 3 — AI Viva
 * - 400..499: Dev 4 — Red Zone & Faculty Assessment
 *
 * Out-of-order merge safety:
 * Each migration version is recorded individually in `schema_migrations` (not a single
 * high-water mark), so if Dev 2 merges version 200 before Dev 1 merges version 100,
 * version 100 will still apply cleanly inside its own transaction on next startup.
 */
export const MIGRATIONS: Migration[] = [
  migration001InitialSchema,
  migration002AuthRolesInvitations,
  migration003AcademicClasses,
];

function backupDatabaseFile(dbPath: string): string | null {
  if (!dbPath || dbPath === ":memory:") return null;
  if (!fs.existsSync(dbPath)) return null;
  const stat = fs.statSync(dbPath);
  if (stat.size === 0) return null;

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = `${dbPath}.bak.${stamp}`;
  fs.copyFileSync(dbPath, backupPath);
  return backupPath;
}

export function assertUniqueMigrationVersions(migrations: Migration[]): void {
  const seen = new Map<number, string>();
  for (const m of migrations) {
    const prev = seen.get(m.version);
    if (prev) {
      throw new Error(
        `Duplicate migration version ${m.version}: "${prev}" and "${m.name}".`
      );
    }
    seen.set(m.version, m.name);
  }
}

export function runMigrationsWithList(
  db: DatabaseSync,
  dbPath: string,
  migrations: Migration[]
): { appliedVersions: number[]; backupPath: string | null } {
  assertUniqueMigrationVersions(migrations);

  const hadExistingTables = tableExists(db, "users") || tableExists(db, "projects");

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      ownership TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db
    .prepare("SELECT version FROM schema_migrations")
    .all() as { version: number }[];
  const appliedSet = new Set(appliedRows.map((r) => Number(r.version)));

  const pending = [...migrations]
    .sort((a, b) => a.version - b.version)
    .filter((m) => !appliedSet.has(m.version));

  if (pending.length === 0) {
    return { appliedVersions: [], backupPath: null };
  }

  let backupPath: string | null = null;
  if (hadExistingTables && dbPath !== ":memory:") {
    backupPath = backupDatabaseFile(dbPath);
  }

  const appliedVersions: number[] = [];
  const recordMigration = db.prepare(
    "INSERT INTO schema_migrations (version, name, ownership, applied_at) VALUES (?, ?, ?, ?)"
  );

  for (const migration of pending) {
    db.exec("BEGIN;");
    try {
      migration.up(db);
      recordMigration.run(
        migration.version,
        migration.name,
        migration.ownership,
        new Date().toISOString()
      );
      db.exec("COMMIT;");
      appliedVersions.push(migration.version);
    } catch (err) {
      db.exec("ROLLBACK;");
      throw err;
    }
  }

  return { appliedVersions, backupPath };
}

export function runMigrations(
  db: DatabaseSync,
  dbPath: string
): { appliedVersions: number[]; backupPath: string | null } {
  return runMigrationsWithList(db, dbPath, MIGRATIONS);
}
