import { NextRequest, NextResponse } from "next/server";
import { requireProjectMember } from "@/lib/auth/session";
import {
  filterConfirmationsForViewer,
  repository,
} from "@/lib/db/repository";
import { generateStudentPracticeViva } from "@/lib/ai/gemini";
import { checkRateLimit } from "@/lib/security/rateLimit";

/**
 * STRICTLY STUDENT-ONLY PRACTICE VIVA ENDPOINT
 * Returns practice questions derived ONLY from the requesting student's own
 * claimed work and domains. Never exposes teacher audit prompts, Red Zone
 * warnings, confidential peer flags, or other teammates' private questions.
 */
export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireProjectMember(id);
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const limit = checkRateLimit(
    `viva:practice:${auth.user.id}:${id}`,
    10,
    60_000
  );
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Viva generation rate limit reached. Please wait a minute." },
      { status: 429 }
    );
  }

  const project = repository.getProjectById(id)!;
  const members = repository.listProjectMembers(id);
  const currentMember = members.find((m) => m.userId === auth.user.id);
  if (!currentMember) {
    return NextResponse.json(
      { error: "You are not a member of this project." },
      { status: 403 }
    );
  }

  const allContributions = filterConfirmationsForViewer(
    repository.listContributions(id),
    "student",
    auth.user.id
  );
  const studentOwnContributions = allContributions.filter(
    (c) =>
      c.authorId === auth.user.id ||
      c.coContributors.some((cc) => cc.userId === auth.user.id)
  );

  const practiceViva = await generateStudentPracticeViva({
    project,
    student: currentMember,
    studentContributions: studentOwnContributions,
  });

  return NextResponse.json(practiceViva);
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return POST(req, context);
}
