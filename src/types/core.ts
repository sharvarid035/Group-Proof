export type UserRole = "student" | "teacher";
export type ProjectMemberRole = "leader" | "member";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isDemo?: boolean;
  credentialEnrolled?: boolean;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  role: UserRole;
  isDemo?: boolean;
}

export const DEFAULT_DOMAINS = [
  "Coding",
  "Research",
  "Documentation",
  "Testing",
  "Presentation",
  "Hardware",
  "Video Editing",
  "Script Writing",
] as const;

export interface Project {
  id: string;
  name: string;
  description: string;
  teamSize: number;
  domains: string[];
  studentInviteCode: string;
  teacherShareCode: string;
  createdBy: string;
  createdAt: string;
}

export interface ProjectMember {
  projectId: string;
  userId: string;
  userName: string;
  userEmail: string;
  memberRole: ProjectMemberRole;
  domains: string[];
  joinedAt: string;
}

export interface TeacherProjectLink {
  projectId: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  isMentor: boolean;
  addedAt: string;
}

export interface InvitationCodeRecord {
  id: string;
  projectId: string;
  code: string;
  role: UserRole;
  createdBy: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  maxUses: number | null;
  useCount: number;
  createdAt: string;
}

export interface SafeProjectPayload extends Omit<Project, "teacherShareCode"> {
  teacherShareCode?: string;
}
