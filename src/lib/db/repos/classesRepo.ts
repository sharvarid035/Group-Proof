import type { AcademicClass, AcademicClassSummary } from "@/types/classes";
import { generateId } from "@/lib/auth/tokens";
import { getDatabase } from "../sqlite";

type AcademicClassRow = {
  id: string;
  name: string;
  department: string;
  academic_year: string;
  semester: string;
  division: string;
  batch: string | null;
  course: string;
  created_by: string;
  created_at: string;
};

function mapClass(row: AcademicClassRow): AcademicClass {
  return {
    id: row.id,
    name: row.name,
    department: row.department,
    academicYear: row.academic_year,
    semester: row.semester,
    division: row.division,
    batch: row.batch,
    course: row.course,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export interface CreateAcademicClassInput {
  name?: string;
  department: string;
  academicYear: string;
  semester: string;
  division: string;
  batch?: string | null;
  course: string;
  createdBy: string;
}

export function createAcademicClass(
  input: CreateAcademicClassInput
): AcademicClass {
  const db = getDatabase();
  const id = generateId("cls");
  const now = new Date().toISOString();
  const department = input.department.trim();
  const academicYear = input.academicYear.trim();
  const semester = input.semester.trim();
  const division = input.division.trim();
  const batch = input.batch?.trim() || null;
  const course = input.course.trim();
  const computedName =
    input.name?.trim() ||
    `${course} · ${department} ${division}${batch ? ` (${batch})` : ""} · ${academicYear} Sem ${semester}`;

  db.prepare(
    `INSERT INTO academic_classes (
      id, name, department, academic_year, semester, division, batch, course, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    computedName,
    department,
    academicYear,
    semester,
    division,
    batch,
    course,
    input.createdBy,
    now
  );

  return getAcademicClassById(id)!;
}

export function getAcademicClassById(id: string): AcademicClass | null {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM academic_classes WHERE id = ?")
    .get(id) as AcademicClassRow | undefined;
  return row ? mapClass(row) : null;
}

export function isTeacherClassOwner(
  classId: string,
  teacherId: string
): boolean {
  const db = getDatabase();
  const row = db
    .prepare(
      "SELECT 1 FROM academic_classes WHERE id = ? AND created_by = ?"
    )
    .get(classId, teacherId);
  return Boolean(row);
}

export function linkProjectToClass(
  classId: string,
  projectId: string,
  linkedBy: string
): void {
  const db = getDatabase();
  db.prepare(
    `INSERT OR IGNORE INTO class_projects (class_id, project_id, linked_by, linked_at)
     VALUES (?, ?, ?, ?)`
  ).run(classId, projectId, linkedBy, new Date().toISOString());
}

export function unlinkProjectFromClass(
  classId: string,
  projectId: string
): boolean {
  const db = getDatabase();
  const res = db
    .prepare(
      "DELETE FROM class_projects WHERE class_id = ? AND project_id = ?"
    )
    .run(classId, projectId);
  return Number(res.changes) > 0;
}

export function listAcademicClassesForTeacher(
  teacherId: string
): AcademicClassSummary[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT * FROM academic_classes
       WHERE created_by = ?
       ORDER BY created_at DESC`
    )
    .all(teacherId) as unknown as AcademicClassRow[];

  if (rows.length === 0) return [];

  const linkRows = db
    .prepare(
      `SELECT cp.class_id, cp.project_id
       FROM class_projects cp
       INNER JOIN academic_classes ac ON ac.id = cp.class_id
       WHERE ac.created_by = ?`
    )
    .all(teacherId) as { class_id: string; project_id: string }[];

  const projectsByClass = new Map<string, string[]>();
  for (const r of linkRows) {
    const arr = projectsByClass.get(r.class_id) ?? [];
    arr.push(r.project_id);
    projectsByClass.set(r.class_id, arr);
  }

  return rows.map((row) => {
    const projectIds = projectsByClass.get(row.id) ?? [];
    let studentCount = 0;
    if (projectIds.length > 0) {
      const placeholders = projectIds.map(() => "?").join(", ");
      const cnt = db
        .prepare(
          `SELECT COUNT(DISTINCT user_id) AS c
           FROM project_members
           WHERE project_id IN (${placeholders})`
        )
        .get(...projectIds) as { c: number };
      studentCount = Number(cnt.c);
    }

    return {
      ...mapClass(row),
      projectIds,
      projectCount: projectIds.length,
      studentCount,
    };
  });
}

export function listProjectIdsForClass(classId: string): string[] {
  const db = getDatabase();
  const rows = db
    .prepare("SELECT project_id FROM class_projects WHERE class_id = ?")
    .all(classId) as { project_id: string }[];
  return rows.map((r) => r.project_id);
}

export function deleteAcademicClass(
  classId: string,
  teacherId: string
): boolean {
  const db = getDatabase();
  const res = db
    .prepare("DELETE FROM academic_classes WHERE id = ? AND created_by = ?")
    .run(classId, teacherId);
  return Number(res.changes) > 0;
}
