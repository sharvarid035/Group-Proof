import { NextRequest, NextResponse } from "next/server";
import { repository } from "@/lib/db/repository";
import {
  attachSessionCookie,
  clearSessionCookie,
  getCurrentSessionUser,
  revokeCurrentSession,
} from "@/lib/auth/session";
import {
  clampText,
  isDemoModeEnabled,
  isValidEmail,
} from "@/lib/security/validation";
import {
  checkRateLimit,
  getRequestClientKey,
} from "@/lib/security/rateLimit";

/**
 * Returns the authenticated user (if any).
 * Never enumerates real users when unauthenticated.
 * Only exposes fictional demo accounts when GROUPPROOF_DEMO_MODE is enabled.
 */
export async function GET() {
  const user = await getCurrentSessionUser();
  const demoMode = isDemoModeEnabled();
  const demoUsers = demoMode
    ? repository.listDemoUsers().map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        isDemo: true,
      }))
    : [];

  return NextResponse.json({ user, demoMode, demoUsers });
}

/**
 * Credential-based sign-in with scrypt password verification and DB-backed opaque session tokens.
 */
export async function POST(req: NextRequest) {
  const clientKey = getRequestClientKey(req);
  const limit = checkRateLimit(`auth:login:${clientKey}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    email?: unknown;
    password?: unknown;
  } | null;

  const email = clampText(body?.email, 254).toLowerCase();
  const password = typeof body?.password === "string" ? body.password : "";

  if (!isValidEmail(email) || !password) {
    return NextResponse.json(
      { error: "Please enter a valid email address and password." },
      { status: 400 }
    );
  }

  const result = repository.authenticateUserWithPassword(email, password);
  if (!result.ok) {
    if (result.reason === "needs_enrollment") {
      return NextResponse.json(
        {
          error:
            "This legacy account does not have a password enrolled yet. Please contact your administrator or use demo mode if enabled.",
        },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  await revokeCurrentSession();
  const session = repository.createSession(result.user.id);
  const res = NextResponse.json({ user: result.user });
  attachSessionCookie(res, session.token);
  return res;
}

/**
 * Revokes the current server-side session token and clears the cookie.
 */
export async function DELETE() {
  await revokeCurrentSession();
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
