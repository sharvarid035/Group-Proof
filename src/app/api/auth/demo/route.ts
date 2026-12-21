import { NextRequest, NextResponse } from "next/server";
import { repository } from "@/lib/db/repository";
import { ensureDemoAccountsProvisioned } from "@/lib/db/seed";
import { attachSessionCookie, revokeCurrentSession } from "@/lib/auth/session";
import { clampText, isDemoModeEnabled } from "@/lib/security/validation";
import {
  checkRateLimit,
  getRequestClientKey,
} from "@/lib/security/rateLimit";

/**
 * Explicit Demo Mode quick sign-in endpoint.
 * - Disabled when GROUPPROOF_DEMO_MODE=false.
 * - Revokes any prior session before creating a fresh session so role/user switches never leak.
 * - Only authenticates fictional accounts marked `is_demo = 1` (NEVER real accounts).
 * - Supports `{ userId }`, `{ demoEmail }`, or `{ role: "student" | "teacher" }`.
 */
export async function POST(req: NextRequest) {
  if (!isDemoModeEnabled()) {
    return NextResponse.json(
      { error: "Demo mode is disabled in this environment." },
      { status: 403 }
    );
  }

  const clientKey = getRequestClientKey(req);
  const limit = checkRateLimit(`auth:demo:${clientKey}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many demo requests. Please try again shortly." },
      { status: 429 }
    );
  }

  ensureDemoAccountsProvisioned();

  const body = (await req.json().catch(() => null)) as {
    userId?: unknown;
    demoEmail?: unknown;
    role?: unknown;
  } | null;

  const userId = clampText(body?.userId, 64);
  const demoEmail = clampText(body?.demoEmail, 254).toLowerCase();
  const requestedRole =
    body?.role === "student" || body?.role === "teacher" ? body.role : null;

  if (!userId && !demoEmail && !requestedRole) {
    const demoUsers = repository.listDemoUsers().map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      isDemo: true,
    }));
    return NextResponse.json({ demoUsers });
  }

  const demoUsers = repository.listDemoUsers();
  const user = userId
    ? repository.getUserById(userId)
    : demoEmail
    ? demoUsers.find((u) => u.email.toLowerCase() === demoEmail) ?? null
    : demoUsers.find((u) => u.role === requestedRole) ?? null;

  if (!user || !user.isDemo) {
    return NextResponse.json(
      { error: "Requested account is not an available fictional demo user." },
      { status: 403 }
    );
  }

  await revokeCurrentSession();
  const session = repository.createSession(user.id);
  const res = NextResponse.json({ user });
  attachSessionCookie(res, session.token);
  return res;
}
