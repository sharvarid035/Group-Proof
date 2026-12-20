import { notFound, redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import {
  filterConfirmationsForViewer,
  repository,
} from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import { ProjectWorkspaceClient } from "@/components/workspace/ProjectWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function ProjectWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const { tab } = await searchParams;
  const project = repository.getProjectById(id);
  if (!project) {
    notFound();
  }

  const memberRole =
    user.role === "student" ? repository.getMemberRole(id, user.id) : null;
  const hasAccess =
    user.role === "student"
      ? Boolean(memberRole)
      : repository.isTeacherLinked(id, user.id);

  if (!hasAccess) {
    redirect(user.role === "teacher" ? "/teacher" : "/student");
  }

  const members = repository.listProjectMembers(id);
  const teachers = repository.listProjectTeachers(id);
  const contributions = filterConfirmationsForViewer(
    repository.listContributions(id),
    user.role,
    user.id
  );
  const analytics = computeProjectAnalytics(project, members, contributions);
  const canManageCodes = user.role === "teacher" || memberRole === "leader";
  const inviteCodes = canManageCodes
    ? repository.listInvitationCodesForProject(id)
    : [];

  return (
    <ProjectWorkspaceClient
      user={user}
      project={{
        ...project,
        teacherShareCode: canManageCodes ? project.teacherShareCode : undefined,
      }}
      memberRole={memberRole}
      initialMembers={members}
      initialTeachers={teachers}
      initialContributions={contributions}
      initialAnalytics={analytics}
      initialInviteCodes={inviteCodes}
      initialTab={tab}
    />
  );
}
