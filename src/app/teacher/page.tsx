import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import {
  TeacherDashboardClient,
  type TeacherPendingEvidenceItem,
  type TeacherProjectSummary,
  type TeacherRecentActivityItem,
} from "@/components/TeacherDashboardClient";

export const dynamic = "force-dynamic";

export default async function TeacherDashboardPage() {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "student") {
    redirect("/student");
  }

  const academicClasses = repository.listAcademicClassesForTeacher(user.id);
  const rawProjects = repository.listProjectsForTeacher(user.id);
  const uniqueStudentIds = new Set<string>();
  const recentActivity: TeacherRecentActivityItem[] = [];
  const pendingReviews: TeacherPendingEvidenceItem[] = [];

  const projects: TeacherProjectSummary[] = rawProjects.map((proj) => {
    const members = repository.listProjectMembers(proj.id);
    const memberIds = members.map((m) => m.userId);
    for (const m of members) uniqueStudentIds.add(m.userId);

    const contributions = repository.listContributions(proj.id);
    const analytics = computeProjectAnalytics(proj, members, contributions);

    let projectPending = 0;
    for (const c of contributions) {
      const flags = c.confirmations.filter((r) => r.status === "flag");
      const confirms = c.confirmations.filter((r) => r.status === "confirm");

      recentActivity.push({
        id: c.id,
        projectId: proj.id,
        projectName: proj.name,
        title: c.title,
        authorName: c.authorName,
        domain: c.domain,
        isInvisibleWork: c.isInvisibleWork,
        flaggedCount: flags.length,
        confirmedCount: confirms.length,
        createdAt: c.createdAt,
      });

      if (flags.length > 0) {
        projectPending += 1;
        pendingReviews.push({
          id: c.id,
          projectId: proj.id,
          projectName: proj.name,
          title: c.title,
          authorName: c.authorName,
          domain: c.domain,
          reason: "flagged",
          flagNote: flags[0]?.note ?? null,
          createdAt: c.createdAt,
        });
      } else if (confirms.length === 0) {
        projectPending += 1;
        pendingReviews.push({
          id: c.id,
          projectId: proj.id,
          projectName: proj.name,
          title: c.title,
          authorName: c.authorName,
          domain: c.domain,
          reason: "unconfirmed",
          createdAt: c.createdAt,
        });
      }
    }

    return {
      id: proj.id,
      name: proj.name,
      description: proj.description,
      teamSize: proj.teamSize,
      domains: proj.domains,
      teacherShareCode: proj.teacherShareCode,
      memberCount: proj.memberCount,
      memberIds,
      contributionCount: proj.contributionCount,
      invisibleWorkCount: analytics.totalInvisibleWork,
      flaggedCount: analytics.totalFlagged,
      pendingReviewCount: projectPending,
      redZones: analytics.redZones,
      memberSummary: analytics.members.map((m) => ({
        userId: m.userId,
        userName: m.userName,
        authoredCount: m.authoredCount,
        coContributedCount: m.coContributedCount,
        sharePercentage: m.sharePercentage,
        weightedSharePercentage: m.weightedSharePercentage,
      })),
    };
  });

  recentActivity.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  pendingReviews.sort((a, b) => {
    if (a.reason !== b.reason) return a.reason === "flagged" ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <TeacherDashboardClient
      user={user}
      initialProjects={projects}
      initialClasses={academicClasses}
      totalUniqueStudents={uniqueStudentIds.size}
      recentActivity={recentActivity}
      pendingReviews={pendingReviews}
    />
  );
}
