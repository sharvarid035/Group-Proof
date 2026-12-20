import { NextResponse } from "next/server";
import { getAppliedMigrations, getDatabase } from "@/lib/db/sqlite";
import { isDemoModeEnabled } from "@/lib/security/validation";

/**
 * Truly read-only health check.
 * Never auto-seeds demo data.
 */
export async function GET() {
  const db = getDatabase();
  const row = db.prepare("SELECT COUNT(*) AS count FROM projects").get() as {
    count: number;
  };
  const migrations = getAppliedMigrations();
  return NextResponse.json({
    ok: true,
    database: "sqlite",
    schemaVersion: migrations[migrations.length - 1]?.version ?? 0,
    projectCount: Number(row.count),
    demoMode: isDemoModeEnabled(),
    aiMode: process.env.GEMINI_API_KEY?.trim()
      ? "gemini"
      : "deterministic-fallback",
  });
}
