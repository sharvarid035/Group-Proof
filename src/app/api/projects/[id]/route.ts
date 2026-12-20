import { NextRequest, NextResponse } from "next/server";
import { requireProjectAccess } from "@/lib/auth/session";
import {
  filterConfirmationsForViewer,
  repository,
} from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await requireProjectAccess(id);
  if (access.error) {
    return NextResponse.json(
      { error: access.error.message },
      { status: access.error.status }
    );
  }

  const project = repository.getProjectById(id)!;
  const members = repository.listProjectMembers(id);
  const teachers = repository.listProjectTeachers(id);
  const rawContributions = repository.listContributions(id);
  const contributions = filterConfirmationsForViewer(
    rawContributions,
    access.role,
    access.user.id
  );
  const analytics = computeProjectAnalytics(project, members, contributions);

  const canManageCodes = access.role === "teacher" || access.isLeader;

  return NextResponse.json({
    project: {
      ...project,
      teacherShareCode: canManageCodes ? project.teacherShareCode : undefined,
    },
    members,
    teachers,
    contributions,
    analytics,
    viewerRole: access.role,
    memberRole: access.memberRole,
  });
}
