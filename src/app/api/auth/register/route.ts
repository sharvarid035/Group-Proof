import { NextRequest, NextResponse } from "next/server";
import { repository } from "@/lib/db/repository";
import { attachSessionCookie, revokeCurrentSession } from "@/lib/auth/session";
import {
  safeSecretEqual,
  validatePasswordStrength,
} from "@/lib/auth/password";
import { clampText, isValidEmail } from "@/lib/security/validation";
import {
  checkRateLimit,
  getRequestClientKey,
} from "@/lib/security/rateLimit";

/**
 * Secure account registration.
 * - Normalizes name, email, and validates password strength.
 * - Queries existing users (and verifies hashed password on conflict without
 *   overwriting existing accounts or leaking raw user rows).
 * - Students register freely and ALWAYS receive role = "student".
 * - Faculty registration requires EITHER a valid single-use faculty_invites token
 *   OR a matching FACULTY_REGISTRATION_CODE server environment secret.
 */
export async function POST(req: NextRequest) {
  const clientKey = getRequestClientKey(req);
  const limit = checkRateLimit(`auth:register:${clientKey}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    accountType?: unknown;
    facultyCode?: unknown;
  } | null;

  const name = clampText(body?.name, 100).replace(/\s+/g, " ");
  const email = clampText(body?.email, 254).toLowerCase();
  const password = typeof body?.password === "string" ? body.password : "";
  const requestedFaculty = body?.accountType === "teacher";
  const facultyCode = clampText(body?.facultyCode, 200);

  if (!name || name.length < 2) {
    return NextResponse.json(
      {
        error: "Please enter your full name (at least 2 characters).",
        field: "name",
      },
      { status: 400 }
    );
  }
  if (!isValidEmail(email)) {
    return NextResponse.json(
      {
        error: "Please enter a valid email address.",
        field: "email",
      },
      { status: 400 }
    );
  }
  const passwordErr = validatePasswordStrength(password);
  if (passwordErr) {
    return NextResponse.json(
      { error: passwordErr, field: "password" },
      { status: 400 }
    );
  }

  // Check existing dataset before consuming any faculty invite token
  const existingUser = repository.getUserByEmail(email);
  if (existingUser) {
    // Perform constant-time scrypt check against stored hash without exposing password oracle or overwriting record
    repository.authenticateUserWithPassword(email, password);
    return NextResponse.json(
      {
        error: "An account with this email already exists. Sign in instead.",
        code: "EMAIL_EXISTS",
        field: "email",
      },
      { status: 409 }
    );
  }

  let role: "student" | "teacher" = "student";
  if (requestedFaculty) {
    if (!facultyCode) {
      return NextResponse.json(
        {
          error:
            "Faculty registration requires an authorized provisioning code or faculty invite token.",
          field: "facultyCode",
        },
        { status: 403 }
      );
    }

    const envCode = process.env.FACULTY_REGISTRATION_CODE?.trim() || "";
    const matchesEnvSecret =
      envCode.length >= 8 && safeSecretEqual(facultyCode, envCode);
    const consumedInvite = matchesEnvSecret
      ? false
      : repository.consumeFacultyInvite(email, facultyCode);

    if (!matchesEnvSecret && !consumedInvite) {
      return NextResponse.json(
        {
          error:
            "Invalid or expired faculty authorization code. Contact your department coordinator.",
          field: "facultyCode",
        },
        { status: 403 }
      );
    }
    role = "teacher";
  }

  try {
    const user = repository.createUserWithPassword({
      name,
      email,
      password,
      role,
    });
    await revokeCurrentSession();
    const session = repository.createSession(user.id);
    const res = NextResponse.json({ user }, { status: 201 });
    attachSessionCookie(res, session.token);
    return res;
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        {
          error: "An account with this email already exists. Sign in instead.",
          code: "EMAIL_EXISTS",
          field: "email",
        },
        { status: 409 }
      );
    }
    throw err;
  }
}
