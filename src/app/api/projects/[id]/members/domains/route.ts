import { NextRequest, NextResponse } from "next/server";
import { requireProjectMember } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { sanitizeDomainList } from "@/lib/security/validation";

export async function PATCH(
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
    domains?: unknown;
  } | null;

  if (!Array.isArray(body?.domains)) {
    return NextResponse.json(
      { error: "Domains must be provided as an array." },
      { status: 400 }
    );
  }

  const validDomains = sanitizeDomainList(body.domains, project.domains);
  const updated = repository.updateMemberDomains(
    id,
    auth.user.id,
    validDomains
  );
  if (!updated) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  return NextResponse.json({ member: updated });
}
