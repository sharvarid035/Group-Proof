import type {
  InvitationCodeRecord,
  Project,
  ProjectMember,
  ProjectMemberRole,
  TeacherProjectLink,
  UserRole,
} from "@/types/core";
import { generateId, generateSecureInviteCode } from "@/lib/auth/tokens";
import { getDatabase } from "../sqlite";
import { getUserById } from "./authRepo";

type ProjectRow = {
  id: string;
  name: string;
  description: string;
  team_size: number;
  domains_json: string;
  student_invite_code: string;
  teacher_share_code: string;
  created_by: string;
  created_at: string;
};

type InvitationCodeRow = {
  id: string;
  project_id: string;
  code: string;
  role: UserRole;
  created_by: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  max_uses: number | null;
  use_count: number;
  created_at: string;
};

function safeParseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    teamSize: row.team_size,
    domains: safeParseStringArray(row.domains_json),
    studentInviteCode: row.student_invite_code,
    teacherShareCode: row.teacher_share_code,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function mapInvitation(row: InvitationCodeRow): InvitationCodeRecord {
  return {
    id: row.id,
    projectId: row.project_id,
    code: row.code,
    role: row.role,
    createdBy: row.created_by,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    maxUses: row.max_uses,
    useCount: Number(row.use_count),
    createdAt: row.created_at,
  };
}

export function generateUniqueInviteCode(prefix: "GP" | "TCH"): string {
  const db = getDatabase();
  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = generateSecureInviteCode(prefix);
    const inInv = db
      .prepare("SELECT id FROM invitation_codes WHERE UPPER(code) = UPPER(?)")
      .get(candidate);
    const col = prefix === "GP" ? "student_invite_code" : "teacher_share_code";
    const inProj = db
      .prepare(`SELECT id FROM projects WHERE UPPER(${col}) = UPPER(?)`)
      .get(candidate);
    if (!inInv && !inProj) {
      return candidate;
    }
  }
  throw new Error("Could not generate a unique invitation code.");
}

export interface CreateProjectInput {
  name: string;
  description: string;
  teamSize: number;
  domains: string[];
  createdBy: string;
  creatorDomains?: string[];
}

export function createProject(input: CreateProjectInput): Project {
  const db = getDatabase();
  const now = new Date().toISOString();
  const cleanDomains = Array.from(
    new Set(input.domains.map((d) => d.trim()).filter(Boolean))
  );
  const domains =
    cleanDomains.length > 0
      ? cleanDomains
      : ["Coding", "Research", "Documentation", "Testing"];

  const studentCode = generateUniqueInviteCode("GP");
  const teacherCode = generateUniqueInviteCode("TCH");
  const project: Project = {
    id: generateId("prj"),
    name: input.name.trim(),
    description: input.description.trim(),
    teamSize: Math.max(1, Math.min(20, Number(input.teamSize) || 4)),
    domains,
    studentInviteCode: studentCode,
    teacherShareCode: teacherCode,
    createdBy: input.createdBy,
    createdAt: now,
  };

  db.exec("BEGIN;");
  try {
    db.prepare(
      `INSERT INTO projects (
        id, name, description, team_size, domains_json,
        student_invite_code, teacher_share_code, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      project.id,
      project.name,
      project.description,
      project.teamSize,
      JSON.stringify(project.domains),
      project.studentInviteCode,
      project.teacherShareCode,
      project.createdBy,
      project.createdAt
    );

    const expiresIn30Days = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    db.prepare(
      `INSERT INTO invitation_codes (
        id, project_id, code, role, created_by, expires_at, revoked_at, max_uses, use_count, created_at
      ) VALUES (?, ?, ?, 'student', ?, ?, NULL, NULL, 0, ?)`
    ).run(generateId("inv"), project.id, studentCode, project.createdBy, expiresIn30Days, now);

    db.prepare(
      `INSERT INTO invitation_codes (
        id, project_id, code, role, created_by, expires_at, revoked_at, max_uses, use_count, created_at
      ) VALUES (?, ?, ?, 'teacher', ?, ?, NULL, NULL, 0, ?)`
    ).run(generateId("inv"), project.id, teacherCode, project.createdBy, expiresIn30Days, now);

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  const creatorDomains =
    input.creatorDomains && input.creatorDomains.length > 0
      ? input.creatorDomains.filter((d) => project.domains.includes(d))
      : project.domains.slice(0, 2);

  joinProjectAsStudent(project.id, input.createdBy, creatorDomains, "leader");
  return project;
}

export function getProjectById(projectId: string): Project | null {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM projects WHERE id = ?")
    .get(projectId) as ProjectRow | undefined;
  return row ? mapProject(row) : null;
}

export function getProjectByStudentInviteCode(code: string): Project | null {
  const db = getDatabase();
  const inv = db
    .prepare(
      "SELECT * FROM invitation_codes WHERE UPPER(code) = UPPER(?) AND role = 'student'"
    )
    .get(code.trim()) as InvitationCodeRow | undefined;
  if (inv) {
    return getProjectById(inv.project_id);
  }
  const row = db
    .prepare("SELECT * FROM projects WHERE UPPER(student_invite_code) = UPPER(?)")
    .get(code.trim()) as ProjectRow | undefined;
  return row ? mapProject(row) : null;
}

export function getProjectByTeacherShareCode(code: string): Project | null {
  const db = getDatabase();
  const inv = db
    .prepare(
      "SELECT * FROM invitation_codes WHERE UPPER(code) = UPPER(?) AND role = 'teacher'"
    )
    .get(code.trim()) as InvitationCodeRow | undefined;
  if (inv) {
    return getProjectById(inv.project_id);
  }
  const row = db
    .prepare("SELECT * FROM projects WHERE UPPER(teacher_share_code) = UPPER(?)")
    .get(code.trim()) as ProjectRow | undefined;
  return row ? mapProject(row) : null;
}

export function validateAndRedeemInviteCode(
  code: string,
  expectedRole: UserRole
):
  | { ok: true; project: Project; invitation: InvitationCodeRecord }
  | {
      ok: false;
      reason: "not_found" | "wrong_role" | "expired" | "revoked" | "max_uses";
    } {
  const db = getDatabase();
  const normalized = code.trim().toUpperCase();
  const inv = db
    .prepare("SELECT * FROM invitation_codes WHERE UPPER(code) = UPPER(?)")
    .get(normalized) as InvitationCodeRow | undefined;

  if (!inv) {
    return { ok: false, reason: "not_found" };
  }
  if (inv.role !== expectedRole) {
    return { ok: false, reason: "wrong_role" };
  }
  if (inv.revoked_at) {
    return { ok: false, reason: "revoked" };
  }
  if (inv.expires_at && inv.expires_at <= new Date().toISOString()) {
    return { ok: false, reason: "expired" };
  }
  if (inv.max_uses !== null && inv.use_count >= inv.max_uses) {
    return { ok: false, reason: "max_uses" };
  }

  const project = getProjectById(inv.project_id);
  if (!project) {
    return { ok: false, reason: "not_found" };
  }

  db.prepare(
    "UPDATE invitation_codes SET use_count = use_count + 1 WHERE id = ?"
  ).run(inv.id);

  const updated = db
    .prepare("SELECT * FROM invitation_codes WHERE id = ?")
    .get(inv.id) as InvitationCodeRow;

  return { ok: true, project, invitation: mapInvitation(updated) };
}

export function listInvitationCodesForProject(
  projectId: string
): InvitationCodeRecord[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      "SELECT * FROM invitation_codes WHERE project_id = ? ORDER BY created_at DESC"
    )
    .all(projectId) as InvitationCodeRow[];
  return rows.map(mapInvitation);
}

export function rotateProjectInviteCode(input: {
  projectId: string;
  role: UserRole;
  createdBy: string;
  expiresInDays?: number;
  maxUses?: number | null;
}): InvitationCodeRecord {
  const db = getDatabase();
  const now = new Date().toISOString();
  const prefix = input.role === "teacher" ? "TCH" : "GP";
  const newCode = generateUniqueInviteCode(prefix);
  const expiresAt =
    input.expiresInDays && input.expiresInDays > 0
      ? new Date(
          Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000
        ).toISOString()
      : null;

  db.exec("BEGIN;");
  try {
    db.prepare(
      `UPDATE invitation_codes
       SET revoked_at = ?
       WHERE project_id = ? AND role = ? AND revoked_at IS NULL`
    ).run(now, input.projectId, input.role);

    const id = generateId("inv");
    db.prepare(
      `INSERT INTO invitation_codes (
        id, project_id, code, role, created_by, expires_at, revoked_at, max_uses, use_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 0, ?)`
    ).run(
      id,
      input.projectId,
      newCode,
      input.role,
      input.createdBy,
      expiresAt,
      input.maxUses ?? null,
      now
    );

    const column =
      input.role === "teacher" ? "teacher_share_code" : "student_invite_code";
    db.prepare(`UPDATE projects SET ${column} = ? WHERE id = ?`).run(
      newCode,
      input.projectId
    );

    db.exec("COMMIT;");

    const created = db
      .prepare("SELECT * FROM invitation_codes WHERE id = ?")
      .get(id) as InvitationCodeRow;
    return mapInvitation(created);
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export function revokeInvitationCode(
  projectId: string,
  codeId: string
): boolean {
  const db = getDatabase();
  const res = db
    .prepare(
      `UPDATE invitation_codes
       SET revoked_at = ?
       WHERE id = ? AND project_id = ? AND revoked_at IS NULL`
    )
    .run(new Date().toISOString(), codeId, projectId);
  return Number(res.changes) > 0;
}

export function listProjectsForStudent(
  userId: string
): (Project & { memberCount: number; contributionCount: number })[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT p.*,
        (SELECT COUNT(*) FROM project_members pm2 WHERE pm2.project_id = p.id) AS member_count,
        (SELECT COUNT(*) FROM contributions c WHERE c.project_id = p.id) AS contribution_count
       FROM projects p
       INNER JOIN project_members pm ON pm.project_id = p.id
       WHERE pm.user_id = ?
       ORDER BY p.created_at DESC`
    )
    .all(userId) as (ProjectRow & {
    member_count: number;
    contribution_count: number;
  })[];

  return rows.map((r) => ({
    ...mapProject(r),
    memberCount: Number(r.member_count),
    contributionCount: Number(r.contribution_count),
  }));
}

export function listProjectsForTeacher(
  teacherId: string
): (Project & { memberCount: number; contributionCount: number })[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT p.*,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) AS member_count,
        (SELECT COUNT(*) FROM contributions c WHERE c.project_id = p.id) AS contribution_count
       FROM projects p
       INNER JOIN teacher_projects tp ON tp.project_id = p.id
       WHERE tp.teacher_id = ?
       ORDER BY tp.added_at DESC`
    )
    .all(teacherId) as (ProjectRow & {
    member_count: number;
    contribution_count: number;
  })[];

  return rows.map((r) => ({
    ...mapProject(r),
    memberCount: Number(r.member_count),
    contributionCount: Number(r.contribution_count),
  }));
}

export function isStudentMember(projectId: string, userId: string): boolean {
  const db = getDatabase();
  const row = db
    .prepare("SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?")
    .get(projectId, userId);
  return Boolean(row);
}

export function getMemberRole(
  projectId: string,
  userId: string
): ProjectMemberRole | null {
  const db = getDatabase();
  const row = db
    .prepare(
      "SELECT member_role FROM project_members WHERE project_id = ? AND user_id = ?"
    )
    .get(projectId, userId) as { member_role: ProjectMemberRole } | undefined;
  return row ? row.member_role : null;
}

export function isTeacherLinked(projectId: string, teacherId: string): boolean {
  const db = getDatabase();
  const row = db
    .prepare(
      "SELECT 1 FROM teacher_projects WHERE project_id = ? AND teacher_id = ?"
    )
    .get(projectId, teacherId);
  return Boolean(row);
}

export function joinProjectAsStudent(
  projectId: string,
  userId: string,
  domains: string[] = [],
  memberRole: ProjectMemberRole = "member"
): ProjectMember {
  const db = getDatabase();
  const existing = db
    .prepare(
      `SELECT pm.project_id, pm.user_id, pm.member_role, pm.domains_json, pm.joined_at,
              u.name AS user_name, u.email AS user_email
       FROM project_members pm
       INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ? AND pm.user_id = ?`
    )
    .get(projectId, userId) as
    | {
        project_id: string;
        user_id: string;
        member_role: ProjectMemberRole;
        domains_json: string;
        joined_at: string;
        user_name: string;
        user_email: string;
      }
    | undefined;

  if (existing) {
    return {
      projectId: existing.project_id,
      userId: existing.user_id,
      userName: existing.user_name,
      userEmail: existing.user_email,
      memberRole: existing.member_role,
      domains: safeParseStringArray(existing.domains_json),
      joinedAt: existing.joined_at,
    };
  }

  const joinedAt = new Date().toISOString();
  const cleanDomains = Array.from(
    new Set(domains.map((d) => d.trim()).filter(Boolean))
  );
  db.prepare(
    `INSERT INTO project_members (project_id, user_id, member_role, domains_json, joined_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(projectId, userId, memberRole, JSON.stringify(cleanDomains), joinedAt);

  const user = getUserById(userId);
  return {
    projectId,
    userId,
    userName: user?.name ?? "Student",
    userEmail: user?.email ?? "",
    memberRole,
    domains: cleanDomains,
    joinedAt,
  };
}

export function linkProjectToTeacher(
  projectId: string,
  teacherId: string,
  isMentor = true,
  assignedBy?: string | null
): void {
  const db = getDatabase();
  const existing = isTeacherLinked(projectId, teacherId);
  if (!existing) {
    db.prepare(
      `INSERT INTO teacher_projects (teacher_id, project_id, is_mentor, assigned_by, added_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(
      teacherId,
      projectId,
      isMentor ? 1 : 0,
      assignedBy ?? teacherId,
      new Date().toISOString()
    );
  }
}

export function listProjectTeachers(projectId: string): TeacherProjectLink[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT tp.project_id, tp.teacher_id, tp.is_mentor, tp.added_at,
              u.name AS teacher_name, u.email AS teacher_email
       FROM teacher_projects tp
       INNER JOIN users u ON u.id = tp.teacher_id
       WHERE tp.project_id = ?
       ORDER BY tp.added_at ASC`
    )
    .all(projectId) as {
    project_id: string;
    teacher_id: string;
    is_mentor: number;
    added_at: string;
    teacher_name: string;
    teacher_email: string;
  }[];

  return rows.map((r) => ({
    projectId: r.project_id,
    teacherId: r.teacher_id,
    teacherName: r.teacher_name,
    teacherEmail: r.teacher_email,
    isMentor: Boolean(r.is_mentor),
    addedAt: r.added_at,
  }));
}

export function updateMemberDomains(
  projectId: string,
  userId: string,
  domains: string[]
): ProjectMember | null {
  const db = getDatabase();
  const cleanDomains = Array.from(
    new Set(domains.map((d) => d.trim()).filter(Boolean))
  );
  const result = db
    .prepare(
      "UPDATE project_members SET domains_json = ? WHERE project_id = ? AND user_id = ?"
    )
    .run(JSON.stringify(cleanDomains), projectId, userId);

  if (result.changes === 0) return null;
  const members = listProjectMembers(projectId);
  return members.find((m) => m.userId === userId) ?? null;
}

export function listProjectMembers(projectId: string): ProjectMember[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT pm.project_id, pm.user_id, pm.member_role, pm.domains_json, pm.joined_at,
              u.name AS user_name, u.email AS user_email
       FROM project_members pm
       INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ?
       ORDER BY CASE WHEN pm.member_role = 'leader' THEN 0 ELSE 1 END, pm.joined_at ASC`
    )
    .all(projectId) as {
    project_id: string;
    user_id: string;
    member_role: ProjectMemberRole;
    domains_json: string;
    joined_at: string;
    user_name: string;
    user_email: string;
  }[];

  return rows.map((r) => ({
    projectId: r.project_id,
    userId: r.user_id,
    userName: r.user_name,
    userEmail: r.user_email,
    memberRole: r.member_role,
    domains: safeParseStringArray(r.domains_json),
    joinedAt: r.joined_at,
  }));
}
