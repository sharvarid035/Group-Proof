import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import {
  filterConfirmationsForViewer,
  repository,
} from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import { StudentHubClient } from "@/components/StudentHubClient";

export const dynamic = "force-dynamic";

export default async function StudentHubPage() {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "teacher") {
    redirect("/teacher");
  }

  const rawProjects = repository.listProjectsForStudent(user.id);
  const projects = rawProjects.map((proj) => {
    const members = repository.listProjectMembers(proj.id);
    const visibleContributions = filterConfirmationsForViewer(
      repository.listContributions(proj.id),
      "student",
      user.id
    );
    const analytics = computeProjectAnalytics(proj, members, visibleContributions);
    const memberRole = repository.getMemberRole(proj.id, user.id);

    return {
      ...proj,
      teacherShareCode:
        memberRole === "leader" ? proj.teacherShareCode : undefined,
      memberRole,
      redZoneCount: analytics.redZones.length,
      redZones: analytics.redZones,
      members,
      contributions: visibleContributions,
    };
  });

  return <StudentHubClient user={user} initialProjects={projects} />;
}
