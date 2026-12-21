import type {
  Contribution,
  Project,
  ProjectMember,
} from "@/types/domain";

/**
 * Shared fictional test fixtures for independent module development & testing.
 * Never use real student data in fixtures or tests.
 */
export function buildFixtureProject(
  overrides: Partial<Project> = {}
): Project {
  return {
    id: "prj_fixture_001",
    name: "Fixture Campus Lab Queue System",
    description: "Fictional academic project used for isolated unit tests.",
    teamSize: 3,
    domains: ["Coding", "Research", "Testing", "Documentation"],
    studentInviteCode: "GP-TEST0001",
    teacherShareCode: "TCH-TEST0001",
    createdBy: "usr_fixture_leader",
    createdAt: "2026-11-01T10:00:00.000Z",
    ...overrides,
  };
}

export function buildFixtureMembers(
  projectId = "prj_fixture_001"
): ProjectMember[] {
  return [
    {
      projectId,
      userId: "usr_fixture_leader",
      userName: "Fixture Leader",
      userEmail: "leader@fixture.local",
      memberRole: "leader",
      domains: ["Coding", "Testing"],
      joinedAt: "2026-11-01T10:00:00.000Z",
    },
    {
      projectId,
      userId: "usr_fixture_member_1",
      userName: "Fixture Researcher",
      userEmail: "research@fixture.local",
      memberRole: "member",
      domains: ["Research", "Documentation"],
      joinedAt: "2026-11-02T10:00:00.000Z",
    },
    {
      projectId,
      userId: "usr_fixture_member_2",
      userName: "Fixture Tester",
      userEmail: "tester@fixture.local",
      memberRole: "member",
      domains: ["Testing", "Coding"],
      joinedAt: "2026-11-03T10:00:00.000Z",
    },
  ];
}

export function buildFixtureContributions(
  projectId = "prj_fixture_001"
): Contribution[] {
  return [
    {
      id: "ctr_fixture_1",
      projectId,
      authorId: "usr_fixture_leader",
      authorName: "Fixture Leader",
      title: "Implemented queue reservation endpoint",
      description: "Created REST route for lab seat reservations with conflict check.",
      domain: "Coding",
      evidenceType: "github_pr",
      evidenceUrl: "https://github.com/example/fixture/pull/1",
      isInvisibleWork: false,
      coContributors: [
        { userId: "usr_fixture_member_2", userName: "Fixture Tester" },
      ],
      aiClassification: null,
      confirmations: [],
      createdAt: "2026-12-10T10:00:00.000Z",
    },
    {
      id: "ctr_fixture_2",
      projectId,
      authorId: "usr_fixture_member_1",
      authorName: "Fixture Researcher",
      title: "Surveyed lab scheduling algorithms",
      description: "Compared FIFO vs priority queue fairness across 3 papers.",
      domain: "Research",
      evidenceType: "offline_research",
      evidenceUrl: null,
      isInvisibleWork: true,
      coContributors: [],
      aiClassification: null,
      confirmations: [],
      createdAt: "2026-12-12T10:00:00.000Z",
    },
  ];
}
