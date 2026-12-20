import type { Migration } from "./types";

export const migration003AcademicClasses: Migration = {
  version: 3,
  name: "academic_classes",
  ownership: "foundation",
  up: (db) => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS academic_classes (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        department TEXT NOT NULL,
        academic_year TEXT NOT NULL,
        semester TEXT NOT NULL,
        division TEXT NOT NULL,
        batch TEXT,
        course TEXT NOT NULL,
        created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS class_projects (
        class_id TEXT NOT NULL REFERENCES academic_classes(id) ON DELETE CASCADE,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        linked_by TEXT REFERENCES users(id) ON DELETE SET NULL,
        linked_at TEXT NOT NULL,
        PRIMARY KEY (class_id, project_id)
      );

      CREATE INDEX IF NOT EXISTS idx_academic_classes_creator
        ON academic_classes(created_by);

      CREATE INDEX IF NOT EXISTS idx_class_projects_project
        ON class_projects(project_id);
    `);
  },
};
