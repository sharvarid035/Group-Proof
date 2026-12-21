import { hasColumn, type Migration } from "./types";
import { generateId } from "@/lib/auth/tokens";

export const migration002AuthRolesInvitations: Migration = {
  version: 2,
  name: "auth_roles_invitations",
  ownership: "foundation",
  up: (db) => {
    // 1. Metadata table (tracks one-time demo seed markers safely)
    db.exec(`
      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    // 2. Credential fields on users (preserve existing passwordless accounts safely without auto-authenticating)
    if (!hasColumn(db, "users", "password_hash")) {
      db.exec("ALTER TABLE users ADD COLUMN password_hash TEXT;");
    }
    if (!hasColumn(db, "users", "password_salt")) {
      db.exec("ALTER TABLE users ADD COLUMN password_salt TEXT;");
    }
    if (!hasColumn(db, "users", "is_demo")) {
      db.exec("ALTER TABLE users ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0;");
    }
    if (!hasColumn(db, "users", "credential_enrolled")) {
      db.exec(
        "ALTER TABLE users ADD COLUMN credential_enrolled INTEGER NOT NULL DEFAULT 0;"
      );
    }

    // 3. Server-backed expiring/revocable sessions (stores SHA-256 hash of opaque token)
    db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        token_hash TEXT NOT NULL UNIQUE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        revoked_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user
        ON sessions(user_id);

      CREATE INDEX IF NOT EXISTS idx_sessions_token_hash
        ON sessions(token_hash);
    `);

    // 4. Single-use authorized faculty provisioning invites
    db.exec(`
      CREATE TABLE IF NOT EXISTS faculty_invites (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        created_by TEXT,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL
      );
    `);

    // 5. Project-level roles: team leader vs member
    if (!hasColumn(db, "project_members", "member_role")) {
      db.exec(
        "ALTER TABLE project_members ADD COLUMN member_role TEXT NOT NULL DEFAULT 'member' CHECK (member_role IN ('leader', 'member'));"
      );
    }
    // Backfill project creators as team leaders
    db.exec(`
      UPDATE project_members
      SET member_role = 'leader'
      WHERE EXISTS (
        SELECT 1 FROM projects p
        WHERE p.id = project_members.project_id
          AND p.created_by = project_members.user_id
      );
    `);

    // 6. Authorized faculty mentor indicator on teacher_projects
    if (!hasColumn(db, "teacher_projects", "is_mentor")) {
      db.exec(
        "ALTER TABLE teacher_projects ADD COLUMN is_mentor INTEGER NOT NULL DEFAULT 1;"
      );
    }
    if (!hasColumn(db, "teacher_projects", "assigned_by")) {
      db.exec("ALTER TABLE teacher_projects ADD COLUMN assigned_by TEXT;");
    }

    // 7. Managed invitation codes with expiration, revocation, and use tracking
    db.exec(`
      CREATE TABLE IF NOT EXISTS invitation_codes (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        code TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
        created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        expires_at TEXT,
        revoked_at TEXT,
        max_uses INTEGER,
        use_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_invitation_codes_project
        ON invitation_codes(project_id, role);
    `);

    // Backfill existing projects' student & teacher codes into invitation_codes
    const existingProjects = db
      .prepare(
        "SELECT id, student_invite_code, teacher_share_code, created_by, created_at FROM projects"
      )
      .all() as {
      id: string;
      student_invite_code: string;
      teacher_share_code: string;
      created_by: string;
      created_at: string;
    }[];

    const insertCode = db.prepare(`
      INSERT OR IGNORE INTO invitation_codes (
        id, project_id, code, role, created_by, expires_at, revoked_at, max_uses, use_count, created_at
      ) VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, 0, ?)
    `);

    for (const p of existingProjects) {
      insertCode.run(
        generateId("inv"),
        p.id,
        p.student_invite_code.toUpperCase(),
        "student",
        p.created_by,
        p.created_at
      );
      insertCode.run(
        generateId("inv"),
        p.id,
        p.teacher_share_code.toUpperCase(),
        "teacher",
        p.created_by,
        p.created_at
      );
    }

    // 8. Confidential peer feedback support on peer_confirmations
    if (!hasColumn(db, "peer_confirmations", "is_confidential")) {
      db.exec(
        "ALTER TABLE peer_confirmations ADD COLUMN is_confidential INTEGER NOT NULL DEFAULT 0;"
      );
    }

    // 9. Performance indexes for contributions & co-contributors
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_contributions_author
        ON contributions(author_id);

      CREATE INDEX IF NOT EXISTS idx_co_contributors_user
        ON contribution_co_contributors(user_id);
    `);
  },
};
