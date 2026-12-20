import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { clampText } from "@/lib/security/validation";

/**
 * Links or unlinks an authorized project to a faculty member's academic class.
 * Students never need to duplicate or re-register existing projects.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser("teacher");
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const { id: classId } = await context.params;
  if (!repository.isTeacherClassOwner(classId, auth.user.id)) {
    return NextResponse.json(
      { error: "Academic class not found or not owned by you." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    projectId?: unknown;
  } | null;
  const projectId = clampText(body?.projectId, 64);
  if (!projectId) {
    return NextResponse.json(
      { error: "projectId is required." },
      { status: 400 }
    );
  }

  if (!repository.isTeacherLinked(projectId, auth.user.id)) {
    return NextResponse.json(
      {
        error:
          "You must be linked to a project via its faculty share code before assigning it to a class.",
      },
      { status: 403 }
    );
  }

  repository.linkProjectToClass(classId, projectId, auth.user.id);
  const classes = repository.listAcademicClassesForTeacher(auth.user.id);
  return NextResponse.json({
    ok: true,
    academicClass: classes.find((c) => c.id === classId) ?? null,
  });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser("teacher");
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const { id: classId } = await context.params;
  if (!repository.isTeacherClassOwner(classId, auth.user.id)) {
    return NextResponse.json(
      { error: "Academic class not found or not owned by you." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    projectId?: unknown;
  } | null;
  const projectId = clampText(body?.projectId, 64);
  if (!projectId) {
    return NextResponse.json(
      { error: "projectId is required." },
      { status: 400 }
    );
  }

  repository.unlinkProjectFromClass(classId, projectId);
  const classes = repository.listAcademicClassesForTeacher(auth.user.id);
  return NextResponse.json({
    ok: true,
    academicClass: classes.find((c) => c.id === classId) ?? null,
  });
}
