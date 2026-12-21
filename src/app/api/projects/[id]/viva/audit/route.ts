import { NextRequest, NextResponse } from "next/server";
import { requireLinkedTeacher } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import { generateTeacherAuditViva } from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/security/rateLimit";

/**
 * STRICTLY TEACHER-ONLY VIVA & AUDIT ENDPOINT
 * Enforces role === 'teacher' AND authorized teacher project linkage.
 * Students are always rejected with 403 Forbidden.
 * Generated prompts are faculty review aids only — never proof or grades.
 */
export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireLinkedTeacher(id);
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const limit = checkRateLimit(`viva:audit:${auth.user.id}:${id}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Viva audit rate limit reached. Please wait a minute." },
      { status: 429 }
    );
  }

  const project = repository.getProjectById(id)!;
  const members = repository.listProjectMembers(id);
  const contributions = repository.listContributions(id);
  const analytics = computeProjectAnalytics(project, members, contributions);

  const auditViva = await generateTeacherAuditViva({
    project,
    members,
    contributions,
    analytics,
  });

  return NextResponse.json(auditViva);
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return POST(req, context);
}
