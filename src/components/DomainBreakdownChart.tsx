"use client";

import type { Contribution, MemberAnalytics, ProjectMember } from "@/types/domain";
import { ContributionBreakdownChart } from "@/components/contributions/ContributionBreakdownChart";

interface DomainBreakdownChartProps {
  domains: string[];
  members: (MemberAnalytics | ProjectMember)[];
  contributions: Contribution[];
}

/**
 * Compatibility wrapper forwarding to the redesigned stacked horizontal
 * ContributionBreakdownChart component.
 */
export function DomainBreakdownChart({
  domains,
  members,
  contributions,
}: DomainBreakdownChartProps) {
  const normalized: ProjectMember[] = members.map((m) =>
    "memberRole" in m
      ? m
      : {
          projectId: "",
          userId: m.userId,
          userName: m.userName,
          userEmail: m.userEmail,
          memberRole: "member",
          domains: m.assignedDomains,
          joinedAt: "",
        }
  );

  return (
    <ContributionBreakdownChart
      domains={domains}
      members={normalized}
      contributions={contributions}
    />
  );
}
