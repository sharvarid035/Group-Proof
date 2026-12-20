import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, beforeEach, describe, it } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { getAppliedMigrations, getDatabase, resetDatabaseForTests } from "../src/lib/db/sqlite";
import { assertUniqueMigrationVersions, MIGRATIONS, runMigrationsWithList } from "../src/lib/db/migrations";
import type { Migration } from "../src/lib/db/migrations/types";
import { filterConfirmationsForViewer, repository } from "../src/lib/db/repository";
import { ensureDemoSeeded, resetSeedFlagForTests } from "../src/lib/db/seed";
import { computeProjectAnalytics } from "../src/lib/domain/analytics";
import { isSafeHttpUrl, sanitizeDomainList } from "../src/lib/security/validation";
import { checkRateLimit, resetRateLimitsForTests } from "../src/lib/security/rateLimit";
import { buildFixtureContributions, buildFixtureMembers, buildFixtureProject } from "../src/lib/testing/fixtures";

process.env.DATABASE_PATH = ":memory:";

describe("GroupProof foundation: migrations, auth, roles, security, and contracts", () => {
  beforeEach(() => {
    process.env.DATABASE_PATH = ":memory:";
    resetDatabaseForTests();
    resetSeedFlagForTests();
    resetRateLimitsForTests();
  });

  after(() => {
    resetDatabaseForTests();
  });

  it("applies versioned migrations cleanly and upgrades legacy v1 databases with backup", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gp-mig-"));
    const dbFile = path.join(tmpDir, "legacy.db");

    // Simulate a legacy v1 database without schema_migrations or auth columns
    const legacy = new DatabaseSync(dbFile);
    legacy.exec(`
      CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, role TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, team_size INTEGER NOT NULL, domains_json TEXT NOT NULL, student_invite_code TEXT NOT NULL UNIQUE, teacher_share_code TEXT NOT NULL UNIQUE, created_by TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE project_members (project_id TEXT NOT NULL, user_id TEXT NOT NULL, domains_json TEXT NOT NULL, joined_at TEXT NOT NULL, PRIMARY KEY (project_id, user_id));
      CREATE TABLE teacher_projects (teacher_id TEXT NOT NULL, project_id TEXT NOT NULL, added_at TEXT NOT NULL, PRIMARY KEY (teacher_id, project_id));
      CREATE TABLE contributions (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, author_id TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL, domain TEXT NOT NULL, evidence_type TEXT NOT NULL, evidence_url TEXT, is_invisible_work INTEGER NOT NULL DEFAULT 0, ai_classification_json TEXT, created_at TEXT NOT NULL);
      CREATE TABLE contribution_co_contributors (contribution_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (contribution_id, user_id));
      CREATE TABLE peer_confirmations (id TEXT PRIMARY KEY, contribution_id TEXT NOT NULL, user_id TEXT NOT NULL, status TEXT NOT NULL, note TEXT, created_at TEXT NOT NULL, UNIQUE (contribution_id, user_id));
      INSERT INTO users VALUES ('u_old', 'Legacy Student', 'legacy@college.edu', 'student', '2026-10-01T00:00:00.000Z');
      INSERT INTO projects VALUES ('p_old', 'Legacy Project', 'Existing data must survive', 3, '["Coding"]', 'GP-1111', 'TCH-2222', 'u_old', '2026-10-01T00:00:00.000Z');
      INSERT INTO project_members VALUES ('p_old', 'u_old', '["Coding"]', '2026-10-01T00:00:00.000Z');
    `);
    legacy.close();

    process.env.DATABASE_PATH = dbFile;
    resetDatabaseForTests();
    const upgraded = getDatabase();
    const applied = getAppliedMigrations();
    assert.deepEqual(
      applied.map((m) => m.version),
      [1, 2, 3]
    );

    // Existing user and project preserved; creator promoted to leader; invite codes backfilled
    const legacyUser = repository.getUserById("u_old");
    assert.ok(legacyUser);
    assert.equal(legacyUser.credentialEnrolled, false);
    assert.equal(repository.getMemberRole("p_old", "u_old"), "leader");
    const codes = repository.listInvitationCodesForProject("p_old");
    assert.equal(codes.length, 2);

    // Backup file was created before upgrading
    const files = fs.readdirSync(tmpDir);
    assert.ok(files.some((f) => f.startsWith("legacy.db.bak.")));

    // Legacy passwordless account cannot authenticate without enrolling credentials
    const loginRes = repository.authenticateUserWithPassword("legacy@college.edu", "anything123");
    assert.equal(loginRes.ok, false);
    if (!loginRes.ok) {
      assert.equal(loginRes.reason, "needs_enrollment");
    }

    upgraded.close();
    resetDatabaseForTests();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("enforces hashed passwords, revocable opaque sessions, and single-use faculty invites", () => {
    const student = repository.createUserWithPassword({
      name: "Alice Student",
      email: "alice@test.edu",
      password: "strong-password-123",
      role: "student",
    });
    assert.equal(student.credentialEnrolled, true);

    const badPass = repository.authenticateUserWithPassword("alice@test.edu", "wrong-pass");
    assert.equal(badPass.ok, false);

    const goodPass = repository.authenticateUserWithPassword("alice@test.edu", "strong-password-123");
    assert.equal(goodPass.ok, true);

    const session = repository.createSession(student.id);
    assert.ok(session.token.length >= 32);
    assert.equal(repository.getUserBySessionToken(session.token)?.id, student.id);

    repository.revokeSessionByToken(session.token);
    assert.equal(repository.getUserBySessionToken(session.token), null);

    // Faculty invite is bound to email and single-use
    const invite = repository.createFacultyInvite({
      email: "prof@test.edu",
      expiresInDays: 7,
    });
    assert.equal(repository.consumeFacultyInvite("wrong@test.edu", invite.rawToken), false);
    assert.equal(repository.consumeFacultyInvite("prof@test.edu", invite.rawToken), true);
    assert.equal(repository.consumeFacultyInvite("prof@test.edu", invite.rawToken), false);
  });

  it("validates invitation code expiry, revocation, max uses, and role separation", () => {
    const leader = repository.createUserWithPassword({
      name: "Leader",
      email: "leader@test.edu",
      password: "password-123",
      role: "student",
    });
    const project = repository.createProject({
      name: "Secure Invite Test",
      description: "Testing CSPRNG codes and lifecycle",
      teamSize: 4,
      domains: ["Coding", "Research"],
      createdBy: leader.id,
    });

    assert.equal(repository.getMemberRole(project.id, leader.id), "leader");
    assert.match(project.studentInviteCode, /^GP-[A-Z2-9]{8}$/);
    assert.match(project.teacherShareCode, /^TCH-[A-Z2-9]{8}$/);

    // Wrong role rejected
    assert.equal(
      repository.validateAndRedeemInviteCode(project.studentInviteCode, "teacher").ok,
      false
    );

    // Rotate student code -> old code revoked, new code works with maxUses=1
    const oldCode = project.studentInviteCode;
    const rotated = repository.rotateProjectInviteCode({
      projectId: project.id,
      role: "student",
      createdBy: leader.id,
      expiresInDays: 10,
      maxUses: 1,
    });
    const oldAttempt = repository.validateAndRedeemInviteCode(oldCode, "student");
    assert.equal(oldAttempt.ok, false);
    if (!oldAttempt.ok) assert.equal(oldAttempt.reason, "revoked");

    const firstUse = repository.validateAndRedeemInviteCode(rotated.code, "student");
    assert.equal(firstUse.ok, true);
    const secondUse = repository.validateAndRedeemInviteCode(rotated.code, "student");
    assert.equal(secondUse.ok, false);
    if (!secondUse.ok) assert.equal(secondUse.reason, "max_uses");
  });

  it("protects confidential peer flags from authors while exposing them to faculty and reviewer", () => {
    const s1 = repository.createUserWithPassword({
      name: "Author",
      email: "author@test.edu",
      password: "password-123",
      role: "student",
    });
    const s2 = repository.createUserWithPassword({
      name: "Reviewer",
      email: "rev@test.edu",
      password: "password-123",
      role: "student",
    });
    const project = repository.createProject({
      name: "Privacy Project",
      description: "Testing confidential peer feedback filtering",
      teamSize: 2,
      domains: ["Coding"],
      createdBy: s1.id,
    });
    repository.joinProjectAsStudent(project.id, s2.id, ["Coding"]);
    const c = repository.createContribution({
      projectId: project.id,
      authorId: s1.id,
      title: "Draft submission",
      description: "Initial code drop",
      domain: "Coding",
      evidenceType: "github_pr",
    });
    repository.upsertPeerConfirmation({
      contributionId: c.id,
      userId: s2.id,
      status: "flag",
      note: "Private concern for faculty only",
      isConfidential: true,
    });

    const all = repository.listContributions(project.id);
    assert.equal(filterConfirmationsForViewer(all, "student", s1.id)[0].confirmations.length, 0);
    assert.equal(filterConfirmationsForViewer(all, "student", s2.id)[0].confirmations.length, 1);
    assert.equal(filterConfirmationsForViewer(all, "teacher", "prof_1")[0].confirmations.length, 1);
  });

  it("does not re-seed demo data after deletion marker is stored", () => {
    ensureDemoSeeded();
    const db = getDatabase();
    db.prepare("DELETE FROM projects").run();
    resetSeedFlagForTests();
    ensureDemoSeeded();
    const count = (db.prepare("SELECT COUNT(*) AS c FROM projects").get() as { c: number }).c;
    assert.equal(count, 0);
  });

  it("validates safe URLs, domain allowlists, rate limits, and weighted analytics fixtures", () => {
    assert.equal(isSafeHttpUrl("https://github.com/org/repo/pull/1"), true);
    assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
    assert.equal(isSafeHttpUrl("data:text/html,<script>"), false);

    assert.deepEqual(
      sanitizeDomainList(["Coding", "Hacked", "Coding", "Research"], ["Coding", "Research"]),
      ["Coding", "Research"]
    );

    assert.equal(checkRateLimit("k1", 2, 1000, 100).allowed, true);
    assert.equal(checkRateLimit("k1", 2, 1000, 200).allowed, true);
    assert.equal(checkRateLimit("k1", 2, 1000, 300).allowed, false);

    const project = buildFixtureProject();
    const members = buildFixtureMembers(project.id);
    const contribs = buildFixtureContributions(project.id);
    const analytics = computeProjectAnalytics(project, members, contribs, new Date("2026-12-15T00:00:00.000Z"));
    assert.equal(analytics.totalContributions, 2);
    assert.equal(analytics.totalWeightedCredits, 2.5);
    const tester = analytics.members.find((m) => m.userId === "usr_fixture_member_2")!;
    assert.equal(tester.weightedTotal, 0.5);
    assert.equal(tester.weightedSharePercentage, 20);
    assert.equal(tester.sharePercentage, 0);
  });

  it("keeps logo pointing to /, teacher overview free of viva questions, and auth redirects to /login", () => {
    const brandSrc = fs.readFileSync(path.join(process.cwd(), "src/components/BrandLogo.tsx"), "utf8");
    assert.ok(brandSrc.includes('href="/"'), "BrandLogo must link to /");

    const navbarSrc = fs.readFileSync(path.join(process.cwd(), "src/components/Navbar.tsx"), "utf8");
    assert.ok(navbarSrc.includes('router.push("/login")'), "Sign out must route to /login");
    assert.ok(navbarSrc.includes("Dashboard"), "Navbar must include a separate Dashboard link");

    const teacherSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/TeacherDashboardClient.tsx"),
      "utf8"
    );
    assert.ok(!teacherSrc.includes("VivaPanel"), "Teacher overview must not embed VivaPanel");
    assert.ok(!teacherSrc.includes("/viva/audit"), "Teacher overview must not call viva audit API");
  });

  it("applies out-of-order feature migrations safely and rejects duplicate versions", () => {
    const db = new DatabaseSync(":memory:");
    const m200: Migration = {
      version: 200,
      name: "dna_stub",
      ownership: "dev2",
      up: (d) => d.exec("CREATE TABLE test_dna (id TEXT PRIMARY KEY);"),
    };
    const m100: Migration = {
      version: 100,
      name: "contrib_stub",
      ownership: "dev1",
      up: (d) => d.exec("CREATE TABLE test_contrib (id TEXT PRIMARY KEY);"),
    };

    // Simulate Dev 2 merging migration 200 first
    const first = runMigrationsWithList(db, ":memory:", [...MIGRATIONS, m200]);
    assert.deepEqual(first.appliedVersions, [1, 2, 3, 200]);

    // Later Dev 1 merges migration 100 (lower version than already-applied 200)
    const second = runMigrationsWithList(db, ":memory:", [...MIGRATIONS, m200, m100]);
    assert.deepEqual(second.appliedVersions, [100]);

    // Duplicate version must throw explicitly
    assert.throws(
      () => assertUniqueMigrationVersions([m100, { ...m100, name: "dup" }]),
      /Duplicate migration version 100/
    );
    db.close();
  });

  it("manages academic classes and links existing projects without duplicating student rows", () => {
    const student = repository.createUserWithPassword({
      name: "Class Student",
      email: "cstudent@test.edu",
      password: "password-123",
      role: "student",
    });
    const prof = repository.createUserWithPassword({
      name: "Prof One",
      email: "prof1@test.edu",
      password: "password-123",
      role: "teacher",
    });
    const otherProf = repository.createUserWithPassword({
      name: "Prof Two",
      email: "prof2@test.edu",
      password: "password-123",
      role: "teacher",
    });

    const project = repository.createProject({
      name: "Shared Capstone",
      description: "Existing team project linked into a faculty class",
      teamSize: 3,
      domains: ["Coding", "Research"],
      createdBy: student.id,
    });
    repository.linkProjectToTeacher(project.id, prof.id, true);

    const cls = repository.createAcademicClass({
      department: "CSE",
      academicYear: "2026-27",
      semester: "5",
      division: "A",
      batch: "B1",
      course: "SE Lab",
      createdBy: prof.id,
    });
    assert.equal(repository.isTeacherClassOwner(cls.id, prof.id), true);
    assert.equal(repository.isTeacherClassOwner(cls.id, otherProf.id), false);

    const membersBefore = repository.listProjectMembers(project.id).length;
    repository.linkProjectToClass(cls.id, project.id, prof.id);
    const membersAfter = repository.listProjectMembers(project.id).length;
    assert.equal(membersAfter, membersBefore, "Linking to a class must not duplicate student memberships");

    const profClasses = repository.listAcademicClassesForTeacher(prof.id);
    assert.equal(profClasses.length, 1);
    assert.equal(profClasses[0].projectCount, 1);
    assert.equal(profClasses[0].studentCount, 1);
    assert.equal(repository.listAcademicClassesForTeacher(otherProf.id).length, 0);

    repository.unlinkProjectFromClass(cls.id, project.id);
    assert.equal(repository.listAcademicClassesForTeacher(prof.id)[0].projectCount, 0);
  });
});
