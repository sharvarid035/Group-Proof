import {
  CONTRIBUTION_WEIGHTS,
  type Contribution,
  type DomainScore,
  type MemberAnalytics,
  type Project,
  type ProjectAnalytics,
  type ProjectMember,
  type WeeklyActivityPoint,
} from "@/types/domain";
import { evaluateRedZones } from "./redzone";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

function buildWeekBuckets(weekCount: number, now: Date): {
  weekKey: string;
  weekLabel: string;
  startDate: string;
  startMs: number;
  endMs: number;
}[] {
  const endOfToday = new Date(now);
  endOfToday.setUTCHours(23, 59, 59, 999);
  const endMsAnchor = endOfToday.getTime();

  const buckets = [];
  for (let i = weekCount - 1; i >= 0; i--) {
    const endMs = endMsAnchor - i * WEEK_MS;
    const startMs = endMs - WEEK_MS + 1;
    const startIso = new Date(startMs).toISOString().slice(0, 10);
    const index = weekCount - i;
    buckets.push({
      weekKey: `w${index}`,
      weekLabel: i === 0 ? "This Wk" : `Wk -${i}`,
      startDate: startIso,
      startMs,
      endMs,
    });
  }
  return buckets;
}

function determineCadenceLabel(
  timeline: WeeklyActivityPoint[],
  authoredCount: number
): MemberAnalytics["cadenceLabel"] {
  if (authoredCount <= 1) return "Low Activity";
  const lastTwo = timeline.slice(-2).reduce((sum, w) => sum + w.count, 0);
  const prior = timeline.slice(0, -2).reduce((sum, w) => sum + w.count, 0);
  if (prior >= 2 && lastTwo === 0) return "Early Drop-off";

  const totalTimeline = timeline.reduce((sum, w) => sum + w.count, 0);
  const latestWeek = timeline[timeline.length - 1]?.count ?? 0;
  if (totalTimeline >= 3 && latestWeek / totalTimeline >= 0.65) {
    return "Last-Minute Spike";
  }
  return "Steady Cadence";
}

export function computeProjectAnalytics(
  project: Project,
  members: ProjectMember[],
  contributions: Contribution[],
  now = new Date()
): ProjectAnalytics {
  const activeDomains = Array.from(
    new Set([...project.domains, ...contributions.map((c) => c.domain)])
  );
  const weekBuckets = buildWeekBuckets(5, now);

  const projectWeeklyTimeline: WeeklyActivityPoint[] = weekBuckets.map((b) => ({
    weekKey: b.weekKey,
    weekLabel: b.weekLabel,
    startDate: b.startDate,
    count: contributions.filter((c) => {
      const t = new Date(c.createdAt).getTime();
      return t >= b.startMs && t <= b.endMs;
    }).length,
  }));

  const totalContributions = contributions.length;
  const totalInvisibleWork = contributions.filter((c) => c.isInvisibleWork).length;

  let totalConfirmed = 0;
  let totalFlagged = 0;
  for (const c of contributions) {
    for (const r of c.confirmations) {
      if (r.status === "confirm") totalConfirmed += 1;
      if (r.status === "flag") totalFlagged += 1;
    }
  }

  // First pass: compute per-member raw counts & weighted credits
  const rawMemberData = members.map((member) => {
    const authored = contributions.filter((c) => c.authorId === member.userId);
    const coContributed = contributions.filter((c) =>
      c.coContributors.some((cc) => cc.userId === member.userId)
    );
    const involvedIds = new Set([
      ...authored.map((c) => c.id),
      ...coContributed.map((c) => c.id),
    ]);
    const invisibleWorkCount = contributions.filter(
      (c) => involvedIds.has(c.id) && c.isInvisibleWork
    ).length;

    let confirmedCount = 0;
    let flaggedCount = 0;
    for (const c of authored) {
      for (const r of c.confirmations) {
        if (r.status === "confirm") confirmedCount += 1;
        if (r.status === "flag") flaggedCount += 1;
      }
    }

    const domainScores: DomainScore[] = activeDomains.map((domain) => {
      const authoredInDomain = authored.filter((c) => c.domain === domain);
      const coInDomain = coContributed.filter((c) => c.domain === domain);
      const contributionIds = Array.from(
        new Set([
          ...authoredInDomain.map((c) => c.id),
          ...coInDomain.map((c) => c.id),
        ])
      );
      return {
        domain,
        authoredCount: authoredInDomain.length,
        coContributedCount: coInDomain.length,
        weightedScore:
          authoredInDomain.length * CONTRIBUTION_WEIGHTS.author +
          coInDomain.length * CONTRIBUTION_WEIGHTS.coContributor,
        contributionIds,
      };
    });

    const weightedTotal = domainScores.reduce(
      (sum, ds) => sum + ds.weightedScore,
      0
    );

    const weeklyTimeline: WeeklyActivityPoint[] = weekBuckets.map((b) => ({
      weekKey: b.weekKey,
      weekLabel: b.weekLabel,
      startDate: b.startDate,
      count: authored.filter((c) => {
        const t = new Date(c.createdAt).getTime();
        return t >= b.startMs && t <= b.endMs;
      }).length,
    }));

    return {
      member,
      authored,
      coContributed,
      invisibleWorkCount,
      confirmedCount,
      flaggedCount,
      domainScores,
      weightedTotal,
      weeklyTimeline,
    };
  });

  const totalWeightedCredits = rawMemberData.reduce(
    (sum, m) => sum + m.weightedTotal,
    0
  );

  const memberAnalytics: MemberAnalytics[] = rawMemberData.map((m) => ({
    userId: m.member.userId,
    userName: m.member.userName,
    userEmail: m.member.userEmail,
    assignedDomains: m.member.domains,
    authoredCount: m.authored.length,
    coContributedCount: m.coContributed.length,
    invisibleWorkCount: m.invisibleWorkCount,
    confirmedCount: m.confirmedCount,
    flaggedCount: m.flaggedCount,
    weightedTotal: m.weightedTotal,
    sharePercentage:
      totalContributions > 0
        ? Math.round((m.authored.length / totalContributions) * 100)
        : 0,
    weightedSharePercentage:
      totalWeightedCredits > 0
        ? Math.round((m.weightedTotal / totalWeightedCredits) * 100)
        : 0,
    domainScores: m.domainScores,
    weeklyTimeline: m.weeklyTimeline,
    cadenceLabel: determineCadenceLabel(m.weeklyTimeline, m.authored.length),
  }));

  const redZones = evaluateRedZones({
    project,
    members,
    contributions,
    now,
  });

  return {
    totalContributions,
    totalWeightedCredits,
    totalInvisibleWork,
    totalConfirmed,
    totalFlagged,
    projectWeeklyTimeline,
    members: memberAnalytics,
    redZones,
  };
}
