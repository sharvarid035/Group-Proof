/**
 * Faculty-controlled academic organization types.
 * Projects can be linked to one or more academic classes without requiring
 * students to duplicate or re-register existing projects.
 */

export interface AcademicClass {
  id: string;
  name: string;
  department: string;
  academicYear: string;
  semester: string;
  division: string;
  batch?: string | null;
  course: string;
  createdBy: string;
  createdAt: string;
}

export interface AcademicClassSummary extends AcademicClass {
  projectIds: string[];
  projectCount: number;
  studentCount: number;
}

export interface ClassProjectLink {
  classId: string;
  projectId: string;
  linkedBy: string | null;
  linkedAt: string;
}
