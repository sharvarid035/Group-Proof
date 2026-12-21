import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { ProjectMemberRole, User, UserRole } from "@/types/domain";
import { repository } from "@/lib/db/repository";

export const SESSION_COOKIE_NAME = "groupproof_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

/**
 * Sets an opaque, server-validated session cookie with secure attributes.
 */
export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

/**
 * Validates the opaque session token against the SQLite sessions table.
 * Never auto-seeds the database during normal requests.
 */
export async function getCurrentSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return repository.getUserBySessionToken(token);
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    repository.revokeSessionByToken(token);
  }
}

export async function requireSessionUser(
  expectedRole?: UserRole
): Promise<
  | { user: User; error: null }
  | { user: null; error: { status: number; message: string } }
> {
  const user = await getCurrentSessionUser();
  if (!user) {
    return {
      user: null,
      error: { status: 401, message: "Authentication required. Please sign in." },
    };
  }
  if (expectedRole && user.role !== expectedRole) {
    return {
      user: null,
      error: {
        status: 403,
        message: `Forbidden: ${expectedRole} role required for this endpoint.`,
      },
    };
  }
  return { user, error: null };
}

export async function requireProjectAccess(projectId: string): Promise<
  | {
      user: User;
      role: UserRole;
      memberRole: ProjectMemberRole | null;
      isLeader: boolean;
      error: null;
    }
  | { user: null; error: { status: number; message: string } }
> {
  const auth = await requireSessionUser();
  if (auth.error) return auth;

  const project = repository.getProjectById(projectId);
  if (!project) {
    return {
      user: null,
      error: { status: 404, message: "Project not found." },
    };
  }

  if (auth.user.role === "student") {
    const memberRole = repository.getMemberRole(projectId, auth.user.id);
    if (!memberRole) {
      return {
        user: null,
        error: { status: 403, message: "You do not have access to this project." },
      };
    }
    return {
      user: auth.user,
      role: "student",
      memberRole,
      isLeader: memberRole === "leader",
      error: null,
    };
  }

  if (!repository.isTeacherLinked(projectId, auth.user.id)) {
    return {
      user: null,
      error: {
        status: 403,
        message: "Authorized faculty linkage required for this project.",
      },
    };
  }

  return {
    user: auth.user,
    role: "teacher",
    memberRole: null,
    isLeader: false,
    error: null,
  };
}

export async function requireProjectMember(projectId: string): Promise<
  | { user: User; memberRole: ProjectMemberRole; isLeader: boolean; error: null }
  | { user: null; error: { status: number; message: string } }
> {
  const auth = await requireSessionUser("student");
  if (auth.error) return auth;

  const project = repository.getProjectById(projectId);
  if (!project) {
    return {
      user: null,
      error: { status: 404, message: "Project not found." },
    };
  }

  const memberRole = repository.getMemberRole(projectId, auth.user.id);
  if (!memberRole) {
    return {
      user: null,
      error: {
        status: 403,
        message: "Only student members of this project can perform this action.",
      },
    };
  }

  return {
    user: auth.user,
    memberRole,
    isLeader: memberRole === "leader",
    error: null,
  };
}

export async function requireLinkedTeacher(projectId: string): Promise<
  | { user: User; error: null }
  | { user: null; error: { status: number; message: string } }
> {
  const auth = await requireSessionUser("teacher");
  if (auth.error) return auth;

  const project = repository.getProjectById(projectId);
  if (!project) {
    return {
      user: null,
      error: { status: 404, message: "Project not found." },
    };
  }

  if (!repository.isTeacherLinked(projectId, auth.user.id)) {
    return {
      user: null,
      error: {
        status: 403,
        message: "Authorized faculty access required for this project.",
      },
    };
  }

  return { user: auth.user, error: null };
}

export async function requireProjectLeaderOrTeacher(projectId: string): Promise<
  | { user: User; isTeacher: boolean; error: null }
  | { user: null; error: { status: number; message: string } }
> {
  const access = await requireProjectAccess(projectId);
  if (access.error) return access;

  if (access.role === "teacher" || access.isLeader) {
    return {
      user: access.user,
      isTeacher: access.role === "teacher",
      error: null,
    };
  }

  return {
    user: null,
    error: {
      status: 403,
      message: "Only the team leader or linked faculty mentor can perform this action.",
    },
  };
}
