import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { clampText, sanitizeDomainList } from "@/lib/security/validation";
import { checkRateLimit } from "@/lib/security/rateLimit";

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const limit = checkRateLimit(`projects:join:${auth.user.id}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many invite code attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    code?: unknown;
    domains?: unknown;
  } | null;

  const code = clampText(body?.code, 32).toUpperCase();
  if (!code) {
    return NextResponse.json(
      { error: "Invite or share code is required." },
      { status: 400 }
    );
  }

  if (auth.user.role === "student") {
    if (code.startsWith("TCH-")) {
      return NextResponse.json(
        {
          error:
            "That is a Teacher Share Code (TCH-...). Students must join with a Student Invite Code (GP-...).",
        },
        { status: 400 }
      );
    }

    const redeemed = repository.validateAndRedeemInviteCode(code, "student");
    if (!redeemed.ok) {
      const msg =
        redeemed.reason === "expired"
          ? "That student invite code has expired. Ask your team leader for a fresh code."
          : redeemed.reason === "revoked"
          ? "That student invite code has been revoked."
          : redeemed.reason === "max_uses"
          ? "That student invite code has reached its maximum uses."
          : redeemed.reason === "wrong_role"
          ? "That code is not valid for student access."
          : `No active project found with student invite code "${code}".`;
      return NextResponse.json(
        { error: msg },
        { status: redeemed.reason === "not_found" ? 404 : 400 }
      );
    }

    const project = redeemed.project;
    const requestedDomains = sanitizeDomainList(body?.domains, project.domains);
    const selectedDomains =
      requestedDomains.length > 0
        ? requestedDomains
        : project.domains.slice(0, 2);

    const member = repository.joinProjectAsStudent(
      project.id,
      auth.user.id,
      selectedDomains,
      "member"
    );

    return NextResponse.json({
      project: { ...project, teacherShareCode: undefined },
      member,
    });
  }

  // Faculty joining via TCH-... share code (never counted as a student member)
  if (code.startsWith("GP-")) {
    return NextResponse.json(
      {
        error:
          "That is a Student Invite Code (GP-...). Faculty must link projects using a Teacher Share Code (TCH-...).",
      },
      { status: 400 }
    );
  }

  const redeemed = repository.validateAndRedeemInviteCode(code, "teacher");
  if (!redeemed.ok) {
    const msg =
      redeemed.reason === "expired"
        ? "That teacher share code has expired. Ask the team leader to rotate it."
        : redeemed.reason === "revoked"
        ? "That teacher share code has been revoked."
        : redeemed.reason === "max_uses"
        ? "That teacher share code has reached its maximum uses."
        : redeemed.reason === "wrong_role"
        ? "That code is not valid for faculty access."
        : `No active project found with teacher share code "${code}".`;
    return NextResponse.json(
      { error: msg },
      { status: redeemed.reason === "not_found" ? 404 : 400 }
    );
  }

  repository.linkProjectToTeacher(redeemed.project.id, auth.user.id, true);
  return NextResponse.json({ project: redeemed.project });
}
