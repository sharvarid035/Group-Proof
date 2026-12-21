import { NextRequest, NextResponse } from "next/server";
import { requireProjectLeaderOrTeacher } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import type { UserRole } from "@/types/domain";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireProjectLeaderOrTeacher(id);
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const codes = repository.listInvitationCodesForProject(id);
  return NextResponse.json({ codes });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireProjectLeaderOrTeacher(id);
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    role?: UserRole;
    expiresInDays?: unknown;
    maxUses?: unknown;
  } | null;

  const role = body?.role;
  if (role !== "student" && role !== "teacher") {
    return NextResponse.json(
      { error: "Role must be 'student' or 'teacher'." },
      { status: 400 }
    );
  }

  const expiresInDays = Math.max(
    1,
    Math.min(365, Number(body?.expiresInDays) || 30)
  );
  const rawMaxUses = body?.maxUses;
  const maxUses =
    rawMaxUses === null || rawMaxUses === undefined || rawMaxUses === ""
      ? null
      : Math.max(1, Math.min(100, Number(rawMaxUses) || 10));

  const code = repository.rotateProjectInviteCode({
    projectId: id,
    role,
    createdBy: auth.user.id,
    expiresInDays,
    maxUses,
  });

  return NextResponse.json({ code }, { status: 201 });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireProjectLeaderOrTeacher(id);
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    codeId?: string;
  } | null;
  if (!body?.codeId) {
    return NextResponse.json(
      { error: "codeId is required." },
      { status: 400 }
    );
  }

  const ok = repository.revokeInvitationCode(id, body.codeId);
  if (!ok) {
    return NextResponse.json(
      { error: "Active invitation code not found." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
