import { getDatabase } from "./sqlite";
import { repository } from "./repository";
import { generateId } from "@/lib/auth/tokens";
import { getAppMeta, setAppMeta } from "./repos/authRepo";

let seededThisProcess = false;

const DEMO_SEED_MARKER_KEY = "demo_seed_v1_applied";

function daysAgoIso(days: number, hourOffset = 10): string {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  d.setUTCHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

/**
 * Explicitly seeds the fictional demo project ("Smart Campus Energy Monitor").
 * - Uses a persistent marker in `app_meta` so deleting projects will NOT trigger auto-reseeding.
 * - Marks all demo accounts with `is_demo = 1` so real accounts are never mixed with demo login flows.
 * - Normal HTTP requests should NOT call this directly; invoke via demo endpoint, CLI script, or tests.
 */
export function ensureDemoSeeded(): void {
  if (seededThisProcess) return;
  const db = getDatabase();

  if (getAppMeta(DEMO_SEED_MARKER_KEY)) {
    seededThisProcess = true;
    return;
  }

  const existingProjects = db
    .prepare("SELECT COUNT(*) AS count FROM projects")
    .get() as { count: number };

  if (existingProjects.count > 0) {
    setAppMeta(DEMO_SEED_MARKER_KEY, "skipped_existing_data");
    seededThisProcess = true;
    return;
  }

  // Create 4 fictional student demo users + 1 fictional teacher demo user
  const aarav = repository.upsertUserSession({
    name: "Aarav Mehta",
    email: "aarav@demo.groupproof.local",
    role: "student",
    isDemo: true,
  });
  const riya = repository.upsertUserSession({
    name: "Riya Nair",
    email: "riya@demo.groupproof.local",
    role: "student",
    isDemo: true,
  });
  const kabir = repository.upsertUserSession({
    name: "Kabir Sharma",
    email: "kabir@demo.groupproof.local",
    role: "student",
    isDemo: true,
  });
  const rohan = repository.upsertUserSession({
    name: "Rohan Kulkarni",
    email: "rohan@demo.groupproof.local",
    role: "student",
    isDemo: true,
  });
  const prof = repository.upsertUserSession({
    name: "Prof. Ananya Deshmukh",
    email: "deshmukh@demo.groupproof.local",
    role: "teacher",
    isDemo: true,
  });

  const projectId = "prj_semester_mini_demo";
  const now = daysAgoIso(28, 9);

  db.prepare(
    `INSERT INTO projects (
      id, name, description, team_size, domains_json,
      student_invite_code, teacher_share_code, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    projectId,
    "Semester Mini-Project — Smart Campus Energy Monitor",
    "Full-stack IoT & web analytics portal tracking classroom energy consumption, anomaly alerts, and automated lab power schedules.",
    4,
    JSON.stringify([
      "Coding",
      "Research",
      "Documentation",
      "Testing",
      "Video Editing",
      "Presentation",
    ]),
    "GP-4829",
    "TCH-9012",
    aarav.id,
    now
  );

  // Register managed invitation codes for demo project (no expiry for convenient demo walkthrough)
  db.prepare(
    `INSERT OR IGNORE INTO invitation_codes (
      id, project_id, code, role, created_by, expires_at, revoked_at, max_uses, use_count, created_at
    ) VALUES (?, ?, ?, 'student', ?, NULL, NULL, NULL, 0, ?)`
  ).run(generateId("inv"), projectId, "GP-4829", aarav.id, now);

  db.prepare(
    `INSERT OR IGNORE INTO invitation_codes (
      id, project_id, code, role, created_by, expires_at, revoked_at, max_uses, use_count, created_at
    ) VALUES (?, ?, ?, 'teacher', ?, NULL, NULL, NULL, 0, ?)`
  ).run(generateId("inv"), projectId, "TCH-9012", aarav.id, now);

  // Aarav is team leader; others are members
  repository.joinProjectAsStudent(
    projectId,
    aarav.id,
    ["Coding", "Testing", "Presentation"],
    "leader"
  );
  repository.joinProjectAsStudent(projectId, riya.id, [
    "Research",
    "Documentation",
  ]);
  repository.joinProjectAsStudent(projectId, kabir.id, [
    "Testing",
    "Video Editing",
    "Coding",
  ]);
  repository.joinProjectAsStudent(projectId, rohan.id, [
    "Research",
    "Testing",
  ]);

  // Teacher linked as authorized faculty mentor (never counted as a student member)
  repository.linkProjectToTeacher(projectId, prof.id, true, aarav.id);

  // Seed 16 realistic contributions across 4 weeks:
  // Aarav: 10/16 (62.5% authored) -> triggers Overload Warning (> 60%)
  // Rohan: 2 entries in weeks 1-2, 0 in last 2 weeks -> triggers Drop-off Warning
  const c1 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "DataScience_cybercrime Repository & Analysis Pipeline",
    description:
      "Built the data ingestion, cybercrime dataset preprocessing, and analytical model scripts in GitHub repo sharvarid035/DataScience_cybercrime.",
    domain: "Coding",
    evidenceType: "github_commit",
    evidenceUrl: "https://github.com/sharvarid035/DataScience_cybercrime",
    coContributorIds: [kabir.id],
    createdAt: daysAgoIso(26, 11),
  });

  const c2 = repository.createContribution({
    projectId,
    authorId: rohan.id,
    title: "Benchmarked MQTT vs WebSocket telemetry payload overhead",
    description:
      "Compared packet overhead and battery draw on ESP32 nodes over 500 simulated sensor bursts.",
    domain: "Research",
    evidenceType: "offline_research",
    coContributorIds: [riya.id],
    createdAt: daysAgoIso(25, 14),
  });

  const c3 = repository.createContribution({
    projectId,
    authorId: riya.id,
    title: "Energy Management in India — BEE, PAT/CCTS & Grid Notes",
    description:
      "Compiled policy & engineering notes covering the Energy Conservation Act (2001), Bureau of Energy Efficiency (BEE, est. March 1, 2002), Standards & Labeling (21 categories: 8 mandatory, 13 voluntary), PAT/CCTS, smart meters, IoT demand-side controls, and renewable integration bottlenecks.",
    domain: "Research",
    evidenceType: "doc_citation",
    evidenceUrl: "/proof/energy-management-in-india.docx",
    createdAt: daysAgoIso(23, 16),
  });

  const c4 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Implemented threshold alerting & cron ingestion worker",
    description:
      "Built rolling 15-minute kilowatt spike detector and persisted alert audit history.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/4",
    createdAt: daysAgoIso(21, 15),
  });

  const c5 = repository.createContribution({
    projectId,
    authorId: rohan.id,
    title: "Breadboard LED & Sensor Circuit Bench Test",
    description:
      "Multi-LED breadboard wiring with resistors, capacitor, jumper leads, and 9V battery power supply; verifies signal/status indicator routing before enclosure integration.",
    domain: "Testing",
    evidenceType: "hardware_observation",
    evidenceUrl: "/proof/iot-hardware-prototype.jpeg",
    createdAt: daysAgoIso(19, 13),
  });

  const c6 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Unsuccessful Experiment: WebRTC P2P sensor dashboard sync",
    description:
      "Tested browser-to-browser WebRTC data channels to bypass polling; abandoned due to campus NAT traversal drops and documented findings.",
    domain: "Coding",
    evidenceType: "unsuccessful_experiment",
    coContributorIds: [rohan.id],
    createdAt: daysAgoIso(17, 18),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Built REST polling fallback with exponential backoff",
    description:
      "Replaced failed WebRTC sync with resilient HTTP polling and ETag caching for live room status.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/9",
    createdAt: daysAgoIso(13, 12),
  });

  const c8 = repository.createContribution({
    projectId,
    authorId: riya.id,
    title: "Authored SRS, ERD & API contract documentation",
    description:
      "Completed full system architecture diagram, entity relationships, and endpoint payloads for midterm review.",
    domain: "Documentation",
    evidenceType: "document_slide",
    evidenceUrl: "https://docs.google.com/document/d/energy-monitor-srs-v2",
    coContributorIds: [aarav.id],
    createdAt: daysAgoIso(11, 17),
  });

  const c9 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Debugging Session: Resolved SQLite lock contention on batch writes",
    description:
      "Traced SQLITE_BUSY errors under concurrent sensor bursts; enabled WAL mode and batched inserts inside transactions.",
    domain: "Testing",
    evidenceType: "debugging_session",
    coContributorIds: [kabir.id],
    createdAt: daysAgoIso(9, 20),
  });

  const c10 = repository.createContribution({
    projectId,
    authorId: kabir.id,
    title: "Mentoring & Pair-Debugging: Unblocked chart hydration & test fixtures",
    description:
      "Walked teammates through deterministic timestamp fixtures and fixed SSR mismatch on SVG charts.",
    domain: "Testing",
    evidenceType: "mentoring_unblocking",
    coContributorIds: [aarav.id],
    createdAt: daysAgoIso(8, 19),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Implemented role-based lab schedule overrides",
    description:
      "Added automated evening shutdown schedules and manual lab-in-charge override controls.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/14",
    createdAt: daysAgoIso(6, 14),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Created end-to-end API regression test suite",
    description:
      "Added 18 automated test cases covering ingestion validation, alert triggers, and schedule conflicts.",
    domain: "Testing",
    evidenceType: "bug_report",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/16",
    createdAt: daysAgoIso(4, 16),
  });

  const c13 = repository.createContribution({
    projectId,
    authorId: kabir.id,
    title: "Recorded & edited 3-minute live prototype walkthrough video",
    description:
      "Captured live classroom sensor spike simulation, dashboard alerts, and narrated architecture highlights.",
    domain: "Video Editing",
    evidenceType: "video_demo",
    evidenceUrl: "https://youtu.be/demo-campus-energy-walkthrough",
    createdAt: daysAgoIso(3, 15),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Shared Problem-Solving: Tuned anomaly z-score window with Riya",
    description:
      "Paired on calibrating false-positive rates during morning projector startup surges.",
    domain: "Coding",
    evidenceType: "shared_problem_solving",
    coContributorIds: [riya.id],
    createdAt: daysAgoIso(2, 18),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Project Visual Deck & Wireframes (Canva)",
    description:
      "Compiled the Canva project visual deck, system architecture wireframes, and viva presentation flow.",
    domain: "Presentation",
    evidenceType: "design_link",
    evidenceUrl: "https://canva.link/4jz4v8qbu7xjbdm",
    createdAt: daysAgoIso(1, 21),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Optimized aggregate query indexes for 30-day trend view",
    description:
      "Added composite index on `(room_id, recorded_at)` cutting dashboard load time from 380ms to 24ms.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/19",
    createdAt: daysAgoIso(0, 10),
  });

  // Peer confirmations & 1 constructive flag on Rohan's incomplete test plan
  repository.upsertPeerConfirmation({
    contributionId: c1.id,
    userId: riya.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c1.id,
    userId: kabir.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c2.id,
    userId: riya.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c3.id,
    userId: aarav.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c4.id,
    userId: riya.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c5.id,
    userId: aarav.id,
    status: "flag",
    note: "Checklist uploaded, but calibration readings & test logs are still missing.",
  });
  repository.upsertPeerConfirmation({
    contributionId: c6.id,
    userId: kabir.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c8.id,
    userId: aarav.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c8.id,
    userId: kabir.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c9.id,
    userId: riya.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c10.id,
    userId: aarav.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c13.id,
    userId: aarav.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c13.id,
    userId: riya.id,
    status: "confirm",
  });

  setAppMeta(DEMO_SEED_MARKER_KEY, new Date().toISOString());
  seededThisProcess = true;
}

/**
 * Replaces all evidence records for `prj_demo_campus_showcase` ONLY with the 4
 * verified proof items, leaving all other projects untouched.
 */
export function reseedDemoShowcaseEvidence(
  showcaseId = "prj_demo_campus_showcase"
): boolean {
  const existing = repository.getProjectById(showcaseId);
  if (!existing) return false;

  const aarav = repository.getUserByEmail("aarav@demo.groupproof.local");
  const riya = repository.getUserByEmail("riya@demo.groupproof.local");
  const kabir = repository.getUserByEmail("kabir@demo.groupproof.local");
  if (!aarav || !riya || !kabir) return false;

  const db = getDatabase();
  db.exec("BEGIN;");
  try {
    db.prepare("DELETE FROM contributions WHERE project_id = ?").run(showcaseId);

    const d1 = repository.createContribution({
      projectId: showcaseId,
      authorId: aarav.id,
      title: "DataScience_cybercrime Repository & Analysis Pipeline",
      description:
        "Built data preprocessing and analysis pipelines in GitHub repository sharvarid035/DataScience_cybercrime.",
      domain: "Coding",
      evidenceType: "github_commit",
      evidenceUrl: "https://github.com/sharvarid035/DataScience_cybercrime",
      coContributorIds: [kabir.id],
      createdAt: daysAgoIso(14, 11),
    });
    const d2 = repository.createContribution({
      projectId: showcaseId,
      authorId: riya.id,
      title: "Energy Management in India — BEE, PAT/CCTS & Grid Notes",
      description:
        "Covers the Energy Conservation Act (2001), BEE (est. March 1, 2002), Standards & Labeling (21 categories: 8 mandatory, 13 voluntary), PAT/CCTS, smart meters, IoT controls, and renewable integration bottlenecks.",
      domain: "Research",
      evidenceType: "doc_citation",
      evidenceUrl: "/proof/energy-management-in-india.docx",
      createdAt: daysAgoIso(10, 15),
    });
    repository.createContribution({
      projectId: showcaseId,
      authorId: aarav.id,
      title: "Breadboard LED & Sensor Circuit Bench Test",
      description:
        "Multi-LED breadboard wiring with resistors, capacitor, jumper leads, and 9V battery power supply verifying signal/status indicator routing.",
      domain: "Testing",
      evidenceType: "hardware_observation",
      evidenceUrl: "/proof/iot-hardware-prototype.jpeg",
      createdAt: daysAgoIso(3, 14),
    });
    repository.createContribution({
      projectId: showcaseId,
      authorId: aarav.id,
      title: "Project Visual Deck & Wireframes (Canva)",
      description:
        "Interactive Canva visual deck, system wireframes, and viva architecture overview.",
      domain: "Documentation",
      evidenceType: "design_link",
      evidenceUrl: "https://canva.link/4jz4v8qbu7xjbdm",
      createdAt: daysAgoIso(1, 16),
    });

    repository.upsertPeerConfirmation({
      contributionId: d1.id,
      userId: riya.id,
      status: "confirm",
    });
    repository.upsertPeerConfirmation({
      contributionId: d2.id,
      userId: aarav.id,
      status: "confirm",
    });
    db.exec("COMMIT;");
    return true;
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

/**
 * Guarantees that fictional `is_demo = 1` Student & Teacher accounts and at least
 * one clean, judge-ready demo project exist when `/api/auth/demo` is triggered —
 * even if the local database was previously upgraded from v1 (where legacy users
 * had `is_demo = 0` and `demo_seed_v1_applied` was marked `skipped_existing_data`).
 */
export function ensureDemoAccountsProvisioned(): void {
  ensureDemoSeeded();

  const existingDemoUsers = repository.listDemoUsers();
  const hasDemoStudent = existingDemoUsers.some((u) => u.role === "student");
  const hasDemoTeacher = existingDemoUsers.some((u) => u.role === "teacher");
  if (hasDemoStudent && hasDemoTeacher) {
    return;
  }

  const db = getDatabase();

  const aarav = repository.upsertUserSession({
    name: "Aarav Mehta",
    email: "aarav@demo.groupproof.local",
    role: "student",
    isDemo: true,
  });
  const riya = repository.upsertUserSession({
    name: "Riya Nair",
    email: "riya@demo.groupproof.local",
    role: "student",
    isDemo: true,
  });
  const kabir = repository.upsertUserSession({
    name: "Kabir Sharma",
    email: "kabir@demo.groupproof.local",
    role: "student",
    isDemo: true,
  });
  const rohan = repository.upsertUserSession({
    name: "Rohan Kulkarni",
    email: "rohan@demo.groupproof.local",
    role: "student",
    isDemo: true,
  });
  const prof = repository.upsertUserSession({
    name: "Prof. Ananya Deshmukh",
    email: "deshmukh@demo.groupproof.local",
    role: "teacher",
    isDemo: true,
  });

  // Create a clean, concise showcase project if the demo student has no project yet
  const studentProjects = repository.listProjectsForStudent(aarav.id);
  if (studentProjects.length === 0) {
    const showcaseId = "prj_demo_campus_showcase";
    const existingShowcase = repository.getProjectById(showcaseId);

    if (!existingShowcase) {
      const now = daysAgoIso(18, 10);
      db.prepare(
        `INSERT INTO projects (
          id, name, description, team_size, domains_json,
          student_invite_code, teacher_share_code, created_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        showcaseId,
        "Smart Campus Energy Monitor (Demo)",
        "IoT & analytics dashboard tracking classroom energy usage, anomaly alerts, and automated lab shutdowns.",
        4,
        JSON.stringify(["Coding", "Research", "Documentation", "Testing"]),
        "GP-7314",
        "TCH-8420",
        aarav.id,
        now
      );

      db.prepare(
        `INSERT OR IGNORE INTO invitation_codes (
          id, project_id, code, role, created_by, expires_at, revoked_at, max_uses, use_count, created_at
        ) VALUES (?, ?, ?, 'student', ?, NULL, NULL, NULL, 0, ?)`
      ).run(generateId("inv"), showcaseId, "GP-7314", aarav.id, now);

      db.prepare(
        `INSERT OR IGNORE INTO invitation_codes (
          id, project_id, code, role, created_by, expires_at, revoked_at, max_uses, use_count, created_at
        ) VALUES (?, ?, ?, 'teacher', ?, NULL, NULL, NULL, 0, ?)`
      ).run(generateId("inv"), showcaseId, "TCH-8420", aarav.id, now);

      repository.joinProjectAsStudent(showcaseId, aarav.id, ["Coding", "Testing"], "leader");
      repository.joinProjectAsStudent(showcaseId, riya.id, ["Research", "Documentation"]);
      repository.joinProjectAsStudent(showcaseId, kabir.id, ["Testing", "Coding"]);
      repository.joinProjectAsStudent(showcaseId, rohan.id, ["Research", "Documentation"]);
      repository.linkProjectToTeacher(showcaseId, prof.id, true, aarav.id);

      reseedDemoShowcaseEvidence(showcaseId);
    }
  }
}

export function resetSeedFlagForTests(): void {
  seededThisProcess = false;
}
