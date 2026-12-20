import type { Migration } from "./types";

export const migration001InitialSchema: Migration = {
  version: 1,
  name: "initial_schema",
  ownership: "foundation",
  up: (db) => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        team_size INTEGER NOT NULL DEFAULT 4,
        domains_json TEXT NOT NULL,
        student_invite_code TEXT NOT NULL UNIQUE,
        teacher_share_code TEXT NOT NULL UNIQUE,
        created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS project_members (
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        domains_json TEXT NOT NULL DEFAULT '[]',
        joined_at TEXT NOT NULL,
        PRIMARY KEY (project_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS teacher_projects (
        teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        added_at TEXT NOT NULL,
        PRIMARY KEY (teacher_id, project_id)
      );

      CREATE TABLE IF NOT EXISTS contributions (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        domain TEXT NOT NULL,
        evidence_type TEXT NOT NULL,
        evidence_url TEXT,
        is_invisible_work INTEGER NOT NULL DEFAULT 0,
        ai_classification_json TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS contribution_co_contributors (
        contribution_id TEXT NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        PRIMARY KEY (contribution_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS peer_confirmations (
        id TEXT PRIMARY KEY,
        contribution_id TEXT NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status TEXT NOT NULL CHECK (status IN ('confirm', 'flag')),
        note TEXT,
        created_at TEXT NOT NULL,
        UNIQUE (contribution_id, user_id)
      );

      CREATE INDEX IF NOT EXISTS idx_contributions_project_created
        ON contributions(project_id, created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_project_members_user
        ON project_members(user_id);

      CREATE INDEX IF NOT EXISTS idx_teacher_projects_teacher
        ON teacher_projects(teacher_id);
    `);
  },
};
