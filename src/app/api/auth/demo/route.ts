import { NextRequest, NextResponse } from "next/server";
import { repository } from "@/lib/db/repository";
import { ensureDemoSeeded } from "@/lib/db/seed";
import { attachSessionCookie } from "@/lib/auth/session";
import { clampText, isDemoModeEnabled } from "@/lib/security/validation";
import {
  checkRateLimit,
  getRequestClientKey,
} from "@/lib/security/rateLimit";

/**
 * Explicit Demo Mode quick sign-in endpoint.
 * - Disabled when GROUPPROOF_DEMO_MODE=false.
 * - Only authenticates fictional accounts marked `is_demo = 1` (NEVER real accounts).
 * - Supports either `{ userId }` or one-click `{ role: "student" | "teacher" }`.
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

  ensureDemoSeeded();

  const body = (await req.json().catch(() => null)) as {
    userId?: unknown;
    role?: unknown;
  } | null;

  const userId = clampText(body?.userId, 64);
  const requestedRole =
    body?.role === "student" || body?.role === "teacher" ? body.role : null;

  if (!userId && !requestedRole) {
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
    : demoUsers.find((u) => u.role === requestedRole) ?? null;

  if (!user || !user.isDemo) {
    return NextResponse.json(
      { error: "Requested account is not an available fictional demo user." },
      { status: 403 }
    );
  }

  const session = repository.createSession(user.id);
  const res = NextResponse.json({ user });
  attachSessionCookie(res, session.token);
  return res;
}
