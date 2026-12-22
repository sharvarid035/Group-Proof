import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, beforeEach, describe, it } from "node:test";
import { resetDatabaseForTests } from "../src/lib/db/sqlite";
import { repository } from "../src/lib/db/repository";
import {
  ensureDemoAccountsProvisioned,
  ensureDemoSeeded,
  resetSeedFlagForTests,
} from "../src/lib/db/seed";
import { evaluateRedZones } from "../src/lib/domain/redzone";
import { computeProjectAnalytics } from "../src/lib/domain/analytics";
import { deriveProofDetails } from "../src/lib/domain/proofMetadata";
import {
  buildProjectDnaGraph,
  computeDnaNodePositions,
  getRelatedLineageIds,
} from "../src/lib/domain/projectDna";
import {
  isValidEvidenceType,
  sanitizeEvidenceUrl,
} from "../src/lib/security/validation";
import {
  deterministicClassifyContribution,
  generateStudentPracticeViva,
  generateTeacherAuditViva,
} from "../src/lib/ai/gemini";

process.env.DATABASE_PATH = ":memory:";

describe("GroupProof core domain, persistence, and role separation", () => {
  beforeEach(() => {
    resetDatabaseForTests();
    resetSeedFlagForTests();
  });

  after(() => {
    resetDatabaseForTests();
  });

  it("seeds the demo project with 4 students, 1 non-member teacher, and Red Zone alerts", () => {
    ensureDemoSeeded();

    const project = repository.getProjectByStudentInviteCode("GP-4829");
    assert.ok(project, "Demo project should be reachable via GP-4829");
    assert.equal(project.teacherShareCode, "TCH-9012");

    const members = repository.listProjectMembers(project.id);
    assert.equal(members.length, 4, "Teacher must NOT be counted as a student member");

    const contributions = repository.listContributions(project.id);
    assert.equal(contributions.length, 16);

    const analytics = computeProjectAnalytics(project, members, contributions);
    const alertTypes = new Set(analytics.redZones.map((rz) => rz.type));
    assert.ok(alertTypes.has("overload"), "Aarav >60% should trigger Overload Warning");
    assert.ok(alertTypes.has("dropoff"), "Rohan 0 recent logs should trigger Drop-off Warning");
  });

  it("detects 2-week inactivity Red Zone when project has zero activity for 14+ days", () => {
    const aarav = repository.upsertUserSession({
      name: "Aarav",
      email: "a@test.edu",
      role: "student",
    });
    const riya = repository.upsertUserSession({
      name: "Riya",
      email: "r@test.edu",
      role: "student",
    });

    const project = repository.createProject({
      name: "Stalled Robotics Project",
      description: "Testing 2-week inactivity warning detection",
      teamSize: 2,
      domains: ["Coding", "Hardware"],
      createdBy: aarav.id,
    });
    repository.joinProjectAsStudent(project.id, riya.id, ["Hardware"]);

    const twentyDaysAgo = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString();
    repository.createContribution({
      projectId: project.id,
      authorId: aarav.id,
      title: "Initial motor driver wiring",
      description: "Wired H-bridge to controller pins",
      domain: "Hardware",
      evidenceType: "offline_research",
      createdAt: twentyDaysAgo,
    });

    const alerts = evaluateRedZones({
      project,
      members: repository.listProjectMembers(project.id),
      contributions: repository.listContributions(project.id),
    });

    assert.ok(
      alerts.some((a) => a.type === "inactivity"),
      "Should trigger Inactivity Warning after 14+ silent days"
    );
  });

  it("tracks shared credit for co-contributors and peer confirm/flag reviews", () => {
    const s1 = repository.upsertUserSession({
      name: "Student One",
      email: "s1@test.edu",
      role: "student",
    });
    const s2 = repository.upsertUserSession({
      name: "Student Two",
      email: "s2@test.edu",
      role: "student",
    });
    const project = repository.createProject({
      name: "Shared Credit Project",
      description: "Verifying mentor shout-out and peer confirmation persistence",
      teamSize: 2,
      domains: ["Coding", "Testing"],
      createdBy: s1.id,
    });
    repository.joinProjectAsStudent(project.id, s2.id, ["Testing"]);

    const contrib = repository.createContribution({
      projectId: project.id,
      authorId: s1.id,
      title: "Debugging Session: Fixed async test flake",
      description: "Paired with Student Two to isolate race condition",
      domain: "Testing",
      evidenceType: "debugging_session",
      coContributorIds: [s2.id],
    });

    assert.equal(contrib.isInvisibleWork, true);
    assert.equal(contrib.coContributors.length, 1);

    const reviews = repository.upsertPeerConfirmation({
      contributionId: contrib.id,
      userId: s2.id,
      status: "confirm",
    });
    assert.equal(reviews.length, 1);
    assert.equal(reviews[0].status, "confirm");

    const analytics = computeProjectAnalytics(
      project,
      repository.listProjectMembers(project.id),
      repository.listContributions(project.id)
    );
    const s2Stats = analytics.members.find((m) => m.userId === s2.id)!;
    assert.equal(s2Stats.coContributedCount, 1);
    assert.equal(s2Stats.invisibleWorkCount, 1);
    const testingScore = s2Stats.domainScores.find((d) => d.domain === "Testing")!;
    assert.equal(testingScore.weightedScore, 0.5);
    assert.deepEqual(testingScore.contributionIds, [contrib.id]);
  });

  it("classifies invisible work deterministically and keeps Student Practice Viva strictly scoped", async () => {
    const classified = deterministicClassifyContribution({
      title: "Unsuccessful Experiment: Redis cluster failover",
      description: "Approach failed under split-brain test and was reverted",
      availableDomains: ["Coding", "Research", "Testing"],
    });
    assert.equal(classified.suggestedEvidenceType, "unsuccessful_experiment");

    ensureDemoSeeded();
    const project = repository.getProjectByStudentInviteCode("GP-4829")!;
    const members = repository.listProjectMembers(project.id);
    const contributions = repository.listContributions(project.id);
    const riya = members.find((m) => m.userName.includes("Riya"))!;

    const riyaOwn = contributions.filter(
      (c) =>
        c.authorId === riya.userId ||
        c.coContributors.some((cc) => cc.userId === riya.userId)
    );
    const riyaPractice = await generateStudentPracticeViva({
      project,
      student: riya,
      studentContributions: riyaOwn,
    });

    assert.equal(riyaPractice.mode, "student_practice");
    assert.ok(riyaPractice.questions.length > 0);
    const riyaAllowedIds = new Set(riyaOwn.map((c) => c.id));
    for (const q of riyaPractice.questions) {
      for (const linkedId of q.linkedContributionIds) {
        assert.ok(
          riyaAllowedIds.has(linkedId),
          "Student practice viva must only reference student's own contributions"
        );
      }
    }

    const analytics = computeProjectAnalytics(project, members, contributions);
    const teacherAudit = await generateTeacherAuditViva({
      project,
      members,
      contributions,
      analytics,
    });
    assert.equal(teacherAudit.mode, "teacher_audit");
    assert.equal(teacherAudit.studentAssessments.length, 4);
  });

  it("provisions fictional demo accounts even when existing non-demo projects exist", () => {
    const legacy = repository.upsertUserSession({
      name: "Existing Student",
      email: "existing@college.edu",
      role: "student",
      isDemo: false,
    });
    repository.createProject({
      name: "Existing Non-Demo Project",
      description: "Simulates an upgraded v1 database before demo login",
      teamSize: 2,
      domains: ["Coding", "Research"],
      createdBy: legacy.id,
    });

    // ensureDemoSeeded records skipped_existing_data without creating demo users
    ensureDemoSeeded();
    assert.equal(repository.listDemoUsers().length, 0);

    // ensureDemoAccountsProvisioned recovers cleanly for /api/auth/demo
    ensureDemoAccountsProvisioned();
    const demoUsers = repository.listDemoUsers();
    assert.ok(demoUsers.some((u) => u.role === "student"));
    assert.ok(demoUsers.some((u) => u.role === "teacher"));

    const demoStudent = demoUsers.find((u) => u.role === "student")!;
    const demoProjects = repository.listProjectsForStudent(demoStudent.id);
    assert.ok(demoProjects.length >= 1);
  });

  it("rejects duplicate normalized emails without overwriting hashed credentials", () => {
    const created = repository.createUserWithPassword({
      name: "Sneha Patil",
      email: "  SNEHA@college.edu ",
      password: "strong-password-1",
      role: "student",
    });
    assert.equal(created.email, "sneha@college.edu");

    assert.throws(
      () =>
        repository.createUserWithPassword({
          name: "Imposter Name",
          email: "sneha@COLLEGE.edu",
          password: "other-password-2",
          role: "student",
        }),
      /EMAIL_EXISTS/
    );

    assert.equal(
      repository.authenticateUserWithPassword("sneha@college.edu", "strong-password-1").ok,
      true
    );
    assert.equal(
      repository.authenticateUserWithPassword("sneha@college.edu", "other-password-2").ok,
      false
    );
  });

  it("validates extended artifact types, local /proof/ paths, seeded demo artifacts, and viva references", async () => {
    for (const t of [
      "github_commit",
      "doc_citation",
      "design_link",
      "hardware_observation",
      "github_pr",
      "document_slide",
    ]) {
      assert.equal(isValidEvidenceType(t), true);
    }
    assert.equal(
      sanitizeEvidenceUrl("/proof/energy-management-in-india.docx").valid,
      true
    );
    assert.equal(sanitizeEvidenceUrl("/proof/../secret.txt").valid, false);

    ensureDemoSeeded();
    const project = repository.getProjectByStudentInviteCode("GP-4829")!;
    const members = repository.listProjectMembers(project.id);
    const contributions = repository.listContributions(project.id);

    const byUrl = new Map(contributions.map((c) => [c.evidenceUrl, c]));
    assert.equal(
      byUrl.get("https://github.com/sharvarid035/DataScience_cybercrime")?.evidenceType,
      "github_commit"
    );
    assert.equal(
      byUrl.get("/proof/energy-management-in-india.docx")?.evidenceType,
      "doc_citation"
    );
    assert.equal(
      byUrl.get("https://canva.link/4jz4v8qbu7xjbdm")?.evidenceType,
      "design_link"
    );
    assert.equal(
      byUrl.get("/proof/iot-hardware-prototype.jpeg")?.evidenceType,
      "hardware_observation"
    );

    const iotProof = deriveProofDetails(
      byUrl.get("/proof/iot-hardware-prototype.jpeg")!
    );
    assert.equal(iotProof.badgeLabel, "Hardware / IoT");
    assert.equal(iotProof.isDemoArtifact, true);
    assert.equal(iotProof.previewImageUrl, "/proof/iot-hardware-prototype.jpeg");

    const analytics = computeProjectAnalytics(project, members, contributions);
    const teacherViva = await generateTeacherAuditViva({
      project,
      members,
      contributions,
      analytics,
    });
    const allTeacherQuestions = teacherViva.studentAssessments
      .flatMap((sa) => sa.questions.map((q) => q.question))
      .join(" ");
    assert.ok(allTeacherQuestions.includes("Energy Management in India"));
    assert.ok(
      allTeacherQuestions.includes("Breadboard LED & Sensor Circuit Bench Test")
    );
  });

  it("builds interactive Project DNA graph on prj_demo_campus_showcase linking all 4 verified artifacts", () => {
    const legacy = repository.upsertUserSession({
      name: "Non Demo",
      email: "nondemo@test.edu",
      role: "student",
      isDemo: false,
    });
    repository.createProject({
      name: "Trigger Showcase Provisioning",
      description: "Ensures ensureDemoAccountsProvisioned creates prj_demo_campus_showcase",
      teamSize: 2,
      domains: ["Coding"],
      createdBy: legacy.id,
    });

    ensureDemoAccountsProvisioned();
    const showcase = repository.getProjectById("prj_demo_campus_showcase")!;
    assert.ok(showcase);
    const members = repository.listProjectMembers(showcase.id);
    const contributions = repository.listContributions(showcase.id);
    assert.equal(contributions.length, 4);

    const dna = buildProjectDnaGraph({
      project: showcase,
      members,
      contributions,
    });

    const categories = new Set(dna.nodes.map((n) => n.category));
    for (const expectedCat of [
      "contribution",
      "research",
      "task",
      "experiment",
      "defect",
      "implementation",
      "test",
      "documentation",
      "milestone",
      "outcome",
    ]) {
      assert.ok(
        categories.has(expectedCat as (typeof dna.nodes)[number]["category"]),
        `Missing node category ${expectedCat}`
      );
    }

    assert.ok(dna.edges.some((e) => e.status === "confirmed"));
    assert.ok(dna.edges.some((e) => e.status === "proposed"));

    const allUrls = new Set(
      dna.nodes.flatMap((n) => n.supportingEvidence.map((s) => s.url))
    );
    assert.ok(allUrls.has("https://github.com/sharvarid035/DataScience_cybercrime"));
    assert.ok(allUrls.has("/proof/energy-management-in-india.docx"));
    assert.ok(allUrls.has("https://canva.link/4jz4v8qbu7xjbdm"));
    assert.ok(allUrls.has("/proof/iot-hardware-prototype.jpeg"));

    const pos = computeDnaNodePositions(dna.nodes, dna.edges);
    assert.equal(Object.keys(pos).length, dna.nodes.length);

    const upstream = getRelatedLineageIds("dna_test_bench", dna.edges, "upstream");
    assert.ok(upstream.nodeIds.has("dna_defect_polarity"));
    assert.ok(upstream.nodeIds.has("dna_research_bee"));

    const downstream = getRelatedLineageIds("dna_research_bee", dna.edges, "downstream");
    assert.ok(downstream.nodeIds.has("dna_outcome_demo"));
  });

  it("scopes GuidedTour to Student Workspace tabs and Faculty sidebar without landing-page tour clutter", () => {
    const landingSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/Landing.tsx"),
      "utf8"
    );
    assert.ok(!landingSrc.includes("FirstVisitTour"));
    assert.ok(!landingSrc.includes("GuidedTour"));
    assert.ok(!landingSrc.includes("Take Quick Tour"));

    const tourSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/GuidedTour.tsx"),
      "utf8"
    );
    assert.ok(tourSrc.includes("fixed bottom-5 right-5 z-40"));
    assert.ok(tourSrc.includes("Skip"));
    assert.ok(tourSrc.includes("Back"));
    assert.ok(tourSrc.includes("Next"));
    assert.ok(tourSrc.includes("Finish"));
    assert.ok(!tourSrc.includes("switchTab"));
    assert.ok(!tourSrc.includes("setSection"));

    const workspaceSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/workspace/ProjectWorkspaceClient.tsx"),
      "utf8"
    );
    assert.ok(workspaceSrc.includes("GuidedTour"));
    for (const tabTarget of [
      "tour-ws-overview",
      "tour-ws-log",
      "tour-ws-feed",
      "tour-ws-dna",
      "tour-ws-viva",
      "tour-ws-team",
    ]) {
      assert.ok(workspaceSrc.includes(tabTarget), `Missing ${tabTarget}`);
    }

    const teacherSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/TeacherDashboardClient.tsx"),
      "utf8"
    );
    assert.ok(teacherSrc.includes("GuidedTour"));
    assert.ok(!teacherSrc.includes("tour-faculty-dna"));
    for (const navTarget of [
      "tour-faculty-overview",
      "tour-faculty-classes",
      "tour-faculty-projects",
      "tour-faculty-evidence",
      "tour-faculty-viva",
      "tour-faculty-health",
      "tour-faculty-assessment",
      "tour-faculty-settings",
    ]) {
      assert.ok(teacherSrc.includes(navTarget), `Missing ${navTarget}`);
    }
  });
});
