import { NextRequest, NextResponse } from "next/server";
import { requireProjectMember } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { classifyContribution } from "@/lib/ai/gemini";
import { type EvidenceType } from "@/types/domain";
import {
  clampText,
  isValidEvidenceType,
  sanitizeEvidenceUrl,
} from "@/lib/security/validation";

export async function POST(
  req: NextRequest,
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

  const project = repository.getProjectById(id)!;

  const body = (await req.json().catch(() => null)) as {
    title?: unknown;
    description?: unknown;
    domain?: unknown;
    evidenceType?: unknown;
    evidenceUrl?: unknown;
    coContributorIds?: unknown;
    runAiClassification?: unknown;
    aiClassification?: unknown;
  } | null;

  const title = clampText(body?.title, 180);
  const description = clampText(body?.description, 2000);
  const requestedDomain = clampText(body?.domain, 60);
  const evidenceType = (
    typeof body?.evidenceType === "string" ? body.evidenceType : "github_pr"
  ) as EvidenceType;

  if (!title || title.length < 3) {
    return NextResponse.json(
      { error: "Contribution title must be at least 3 characters." },
      { status: 400 }
    );
  }
  if (!description || description.length < 5) {
    return NextResponse.json(
      { error: "Please provide a brief description of your work or findings." },
      { status: 400 }
    );
  }
  if (!isValidEvidenceType(evidenceType)) {
    return NextResponse.json(
      { error: "Invalid evidence type." },
      { status: 400 }
    );
  }

  // Enforce project domain allowlist
  const domain = requestedDomain || project.domains[0] || "Coding";
  if (!project.domains.includes(domain)) {
    return NextResponse.json(
      {
        error: `Domain "${domain}" is not enabled for this project.`,
      },
      { status: 400 }
    );
  }

  // Enforce safe http/https URL scheme
  const urlCheck = sanitizeEvidenceUrl(
    typeof body?.evidenceUrl === "string" ? body.evidenceUrl : null
  );
  if (!urlCheck.valid) {
    return NextResponse.json({ error: urlCheck.error }, { status: 400 });
  }

  // Avoid unnecessary repeated AI calls on submission when the user did not request it
  let aiClassification = null;
  if (body?.runAiClassification === true) {
    aiClassification = await classifyContribution({
      title,
      description,
      availableDomains: project.domains,
      evidenceUrl: urlCheck.value,
    });
  }

  const members = repository.listProjectMembers(id);
  const validMemberIds = new Set(members.map((m) => m.userId));
  const coContributorIds = Array.isArray(body?.coContributorIds)
    ? body.coContributorIds.filter(
        (uid): uid is string =>
          typeof uid === "string" &&
          validMemberIds.has(uid) &&
          uid !== auth.user.id
      )
    : [];

  const contribution = repository.createContribution({
    projectId: id,
    authorId: auth.user.id,
    title,
    description,
    domain,
    evidenceType,
    evidenceUrl: urlCheck.value,
    coContributorIds,
    aiClassification,
  });

  return NextResponse.json({ contribution }, { status: 201 });
}
