import type {
  AcademicClass,
  AcademicClassSummary,
  Contribution,
  InvitationCodeRecord,
  PeerConfirmation,
  Project,
  ProjectMember,
  ProjectMemberRole,
  TeacherProjectLink,
  User,
  UserRole,
} from "@/types/domain";
import * as authRepo from "./repos/authRepo";
import * as classesRepo from "./repos/classesRepo";
import * as projectsRepo from "./repos/projectsRepo";
import * as contributionsRepo from "./repos/contributionsRepo";

export type { CreateAcademicClassInput } from "./repos/classesRepo";
export type { CreateProjectInput } from "./repos/projectsRepo";
export type { CreateContributionInput } from "./repos/contributionsRepo";
export { filterConfirmationsForViewer } from "./repos/contributionsRepo";

export interface ProjectWithRoleAccess {
  project: Project;
  members: ProjectMember[];
  contributions: Contribution[];
}

/**
 * Abstracted repository contract.
 * Modular implementations live under src/lib/db/repos/*.
 * Note: SQLite driver is synchronous; future PostgreSQL/Supabase migration should wrap in async interface.
 */
export interface GroupProofRepository {
  upsertUserSession(input: {
    name: string;
    email: string;
    role: UserRole;
    isDemo?: boolean;
  }): User;
  createUserWithPassword(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    isDemo?: boolean;
  }): User;
  authenticateUserWithPassword(
    email: string,
    password: string
  ):
    | { ok: true; user: User }
    | { ok: false; reason: "invalid_credentials" | "needs_enrollment" };
  getUserById(id: string): User | null;
  getUserByEmail(email: string): User | null;
  listUsers(role?: UserRole): User[];
  listDemoUsers(): User[];

  createSession(
    userId: string,
    ttlMs?: number
  ): { id: string; token: string; expiresAt: string };
  getUserBySessionToken(rawToken: string): User | null;
  revokeSessionByToken(rawToken: string): void;
  revokeAllSessionsForUser(userId: string): void;

  createFacultyInvite(input: {
    email: string;
    createdBy?: string | null;
    expiresInDays?: number;
  }): { id: string; rawToken: string; expiresAt: string };
  consumeFacultyInvite(email: string, rawToken: string): boolean;

  createProject(input: projectsRepo.CreateProjectInput): Project;
  getProjectById(projectId: string): Project | null;
  getProjectByStudentInviteCode(code: string): Project | null;
  getProjectByTeacherShareCode(code: string): Project | null;
  validateAndRedeemInviteCode(
    code: string,
    expectedRole: UserRole
  ):
    | { ok: true; project: Project; invitation: InvitationCodeRecord }
    | {
        ok: false;
        reason: "not_found" | "wrong_role" | "expired" | "revoked" | "max_uses";
      };
  listInvitationCodesForProject(projectId: string): InvitationCodeRecord[];
  rotateProjectInviteCode(input: {
    projectId: string;
    role: UserRole;
    createdBy: string;
    expiresInDays?: number;
    maxUses?: number | null;
  }): InvitationCodeRecord;
  revokeInvitationCode(projectId: string, codeId: string): boolean;

  listProjectsForStudent(
    userId: string
  ): (Project & { memberCount: number; contributionCount: number })[];
  listProjectsForTeacher(
    teacherId: string
  ): (Project & { memberCount: number; contributionCount: number })[];

  isStudentMember(projectId: string, userId: string): boolean;
  getMemberRole(projectId: string, userId: string): ProjectMemberRole | null;
  isTeacherLinked(projectId: string, teacherId: string): boolean;

  joinProjectAsStudent(
    projectId: string,
    userId: string,
    domains?: string[],
    memberRole?: ProjectMemberRole
  ): ProjectMember;
  linkProjectToTeacher(
    projectId: string,
    teacherId: string,
    isMentor?: boolean,
    assignedBy?: string | null
  ): void;
  listProjectTeachers(projectId: string): TeacherProjectLink[];
  updateMemberDomains(
    projectId: string,
    userId: string,
    domains: string[]
  ): ProjectMember | null;

  listProjectMembers(projectId: string): ProjectMember[];
  listContributions(projectId: string): Contribution[];
  getContributionById(contributionId: string): Contribution | null;
  createContribution(
    input: contributionsRepo.CreateContributionInput
  ): Contribution;
  upsertPeerConfirmation(input: {
    contributionId: string;
    userId: string;
    status: "confirm" | "flag";
    note?: string | null;
    isConfidential?: boolean;
  }): PeerConfirmation[];
  removePeerConfirmation(
    contributionId: string,
    userId: string
  ): PeerConfirmation[];

  createAcademicClass(input: classesRepo.CreateAcademicClassInput): AcademicClass;
  getAcademicClassById(id: string): AcademicClass | null;
  isTeacherClassOwner(classId: string, teacherId: string): boolean;
  linkProjectToClass(classId: string, projectId: string, linkedBy: string): void;
  unlinkProjectFromClass(classId: string, projectId: string): boolean;
  listAcademicClassesForTeacher(teacherId: string): AcademicClassSummary[];
  listProjectIdsForClass(classId: string): string[];
  deleteAcademicClass(classId: string, teacherId: string): boolean;
}

export class SqliteGroupProofRepository implements GroupProofRepository {
  upsertUserSession = authRepo.upsertUserSession;
  createUserWithPassword = authRepo.createUserWithPassword;
  authenticateUserWithPassword = authRepo.authenticateUserWithPassword;
  getUserById = authRepo.getUserById;
  getUserByEmail = authRepo.getUserByEmail;
  listUsers = authRepo.listUsers;
  listDemoUsers = authRepo.listDemoUsers;

  createSession = authRepo.createSession;
  getUserBySessionToken = authRepo.getUserBySessionToken;
  revokeSessionByToken = authRepo.revokeSessionByToken;
  revokeAllSessionsForUser = authRepo.revokeAllSessionsForUser;

  createFacultyInvite = authRepo.createFacultyInvite;
  consumeFacultyInvite = authRepo.consumeFacultyInvite;

  createProject = projectsRepo.createProject;
  getProjectById = projectsRepo.getProjectById;
  getProjectByStudentInviteCode = projectsRepo.getProjectByStudentInviteCode;
  getProjectByTeacherShareCode = projectsRepo.getProjectByTeacherShareCode;
  validateAndRedeemInviteCode = projectsRepo.validateAndRedeemInviteCode;
  listInvitationCodesForProject = projectsRepo.listInvitationCodesForProject;
  rotateProjectInviteCode = projectsRepo.rotateProjectInviteCode;
  revokeInvitationCode = projectsRepo.revokeInvitationCode;

  listProjectsForStudent = projectsRepo.listProjectsForStudent;
  listProjectsForTeacher = projectsRepo.listProjectsForTeacher;

  isStudentMember = projectsRepo.isStudentMember;
  getMemberRole = projectsRepo.getMemberRole;
  isTeacherLinked = projectsRepo.isTeacherLinked;

  joinProjectAsStudent = projectsRepo.joinProjectAsStudent;
  linkProjectToTeacher = projectsRepo.linkProjectToTeacher;
  listProjectTeachers = projectsRepo.listProjectTeachers;
  updateMemberDomains = projectsRepo.updateMemberDomains;

  listProjectMembers = projectsRepo.listProjectMembers;
  listContributions = contributionsRepo.listContributions;
  getContributionById = contributionsRepo.getContributionById;
  createContribution = contributionsRepo.createContribution;
  upsertPeerConfirmation = contributionsRepo.upsertPeerConfirmation;
  removePeerConfirmation = contributionsRepo.removePeerConfirmation;

  createAcademicClass = classesRepo.createAcademicClass;
  getAcademicClassById = classesRepo.getAcademicClassById;
  isTeacherClassOwner = classesRepo.isTeacherClassOwner;
  linkProjectToClass = classesRepo.linkProjectToClass;
  unlinkProjectFromClass = classesRepo.unlinkProjectFromClass;
  listAcademicClassesForTeacher = classesRepo.listAcademicClassesForTeacher;
  listProjectIdsForClass = classesRepo.listProjectIdsForClass;
  deleteAcademicClass = classesRepo.deleteAcademicClass;
}

export const repository = new SqliteGroupProofRepository();
