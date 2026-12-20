import { NextRequest, NextResponse } from "next/server";
import { requireProjectMember } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { clampText } from "@/lib/security/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string; contributionId: string }> }
) {
  const { id, contributionId } = await context.params;
  const auth = await requireProjectMember(id);
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const contribution = repository.getContributionById(contributionId);
  if (!contribution || contribution.projectId !== id) {
    return NextResponse.json(
      { error: "Contribution not found." },
      { status: 404 }
    );
  }

  if (contribution.authorId === auth.user.id) {
    return NextResponse.json(
      { error: "You cannot confirm or flag your own contribution." },
      { status: 400 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    status?: unknown;
    note?: unknown;
    isConfidential?: unknown;
  } | null;

  const status = body?.status;
  if (status === "clear") {
    const confirmations = repository
      .removePeerConfirmation(contributionId, auth.user.id)
      .filter((r) => !r.isConfidential || r.userId === auth.user.id);
    return NextResponse.json({ confirmations });
  }

  if (status !== "confirm" && status !== "flag") {
    return NextResponse.json(
      { error: "Status must be 'confirm', 'flag', or 'clear'." },
      { status: 400 }
    );
  }

  const note = clampText(body?.note, 500) || null;
  const isConfidential = status === "flag" && body?.isConfidential === true;

  const confirmations = repository
    .upsertPeerConfirmation({
      contributionId,
      userId: auth.user.id,
      status,
      note,
      isConfidential,
    })
    .filter((r) => !r.isConfidential || r.userId === auth.user.id);

  return NextResponse.json({ confirmations });
}
