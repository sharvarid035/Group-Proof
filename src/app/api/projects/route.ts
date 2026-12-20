import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import {
  filterConfirmationsForViewer,
  repository,
} from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import { clampText, sanitizeDomainList } from "@/lib/security/validation";

export async function GET() {
  const auth = await requireSessionUser();
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const rawProjects =
    auth.user.role === "student"
      ? repository.listProjectsForStudent(auth.user.id)
      : repository.listProjectsForTeacher(auth.user.id);

  const projects = rawProjects.map((proj) => {
    const members = repository.listProjectMembers(proj.id);
    const allContributions = repository.listContributions(proj.id);
    const visibleContributions = filterConfirmationsForViewer(
      allContributions,
      auth.user.role,
      auth.user.id
    );
    const analytics = computeProjectAnalytics(proj, members, visibleContributions);
    const memberRole =
      auth.user.role === "student"
        ? repository.getMemberRole(proj.id, auth.user.id)
        : null;
    const canViewTeacherCode =
      auth.user.role === "teacher" || memberRole === "leader";

    return {
      ...proj,
      teacherShareCode: canViewTeacherCode ? proj.teacherShareCode : undefined,
      memberRole,
      redZoneCount: analytics.redZones.length,
      redZones: analytics.redZones,
    };
  });

  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser("student");
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    name?: unknown;
    description?: unknown;
    teamSize?: unknown;
    domains?: unknown;
    creatorDomains?: unknown;
  } | null;

  const name = clampText(body?.name, 120);
  const description = clampText(body?.description, 1000);
  const domains = sanitizeDomainList(body?.domains, undefined, 16, 40);
  const creatorDomains = sanitizeDomainList(body?.creatorDomains, domains, 16, 40);

  if (!name || name.length < 3) {
    return NextResponse.json(
      { error: "Project name must be at least 3 characters." },
      { status: 400 }
    );
  }
  if (!description || description.length < 10) {
    return NextResponse.json(
      { error: "Please provide a short project description (at least 10 characters)." },
      { status: 400 }
    );
  }
  if (domains.length === 0) {
    return NextResponse.json(
      { error: "Select at least one valid work domain for the project." },
      { status: 400 }
    );
  }

  const project = repository.createProject({
    name,
    description,
    teamSize: Number(body?.teamSize) || 4,
    domains,
    createdBy: auth.user.id,
    creatorDomains: creatorDomains.length > 0 ? creatorDomains : undefined,
  });

  return NextResponse.json({ project }, { status: 201 });
}
