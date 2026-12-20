import type { DatabaseSync } from "node:sqlite";

export interface Migration {
  /** Monotonic version integer. Allocations:
   * - 001..099: Foundation (core)
   * - 100..199: Dev 1 — Contribution Intelligence
   * - 200..299: Dev 2 — Project DNA
   * - 300..399: Dev 3 — AI Viva
   * - 400..499: Dev 4 — Red Zone & Faculty Assessment
   */
  version: number;
  name: string;
  ownership: string;
  up: (db: DatabaseSync) => void;
}

export function hasColumn(
  db: DatabaseSync,
  table: string,
  column: string
): boolean {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as {
    name: string;
  }[];
  return rows.some((r) => r.name === column);
}

export function tableExists(db: DatabaseSync, table: string): boolean {
  const row = db
    .prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?"
    )
    .get(table);
  return Boolean(row);
}
