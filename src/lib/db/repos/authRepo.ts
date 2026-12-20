import type { User, UserRole } from "@/types/core";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { generateId, generateSessionToken, hashToken } from "@/lib/auth/tokens";
import { getDatabase } from "../sqlite";

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password_hash: string | null;
  password_salt: string | null;
  is_demo: number;
  credential_enrolled: number;
  created_at: string;
}

export function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isDemo: Boolean(row.is_demo),
    credentialEnrolled: Boolean(row.credential_enrolled),
    createdAt: row.created_at,
  };
}

export function createUserWithPassword(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isDemo?: boolean;
}): User {
  const db = getDatabase();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(normalizedEmail);
  if (existing) {
    throw new Error("EMAIL_EXISTS");
  }

  const { hash, salt } = hashPassword(input.password);
  const now = new Date().toISOString();
  const id = generateId("usr");

  db.prepare(
    `INSERT INTO users (
      id, name, email, role, password_hash, password_salt, is_demo, credential_enrolled, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(
    id,
    input.name.trim(),
    normalizedEmail,
    input.role,
    hash,
    salt,
    input.isDemo ? 1 : 0,
    now
  );

  return getUserById(id)!;
}

export function authenticateUserWithPassword(
  email: string,
  password: string
):
  | { ok: true; user: User }
  | { ok: false; reason: "invalid_credentials" | "needs_enrollment" } {
  const db = getDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const row = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(normalizedEmail) as UserRow | undefined;

  if (!row) {
    return { ok: false, reason: "invalid_credentials" };
  }
  if (!row.credential_enrolled || !row.password_hash || !row.password_salt) {
    return { ok: false, reason: "needs_enrollment" };
  }
  const match = verifyPassword(password, row.password_hash, row.password_salt);
  if (!match) {
    return { ok: false, reason: "invalid_credentials" };
  }
  return { ok: true, user: mapUser(row) };
}

/**
 * Legacy helper retained strictly for isolated tests/demo seeding.
 * NEVER call from public authentication endpoints (does not overwrite password/role).
 */
export function upsertUserSession(input: {
  name: string;
  email: string;
  role: UserRole;
  isDemo?: boolean;
}): User {
  const db = getDatabase();
  const normalizedEmail = input.email.trim().toLowerCase();
  const trimmedName = input.name.trim();

  const existing = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(normalizedEmail) as UserRow | undefined;

  if (existing) {
    return mapUser(existing);
  }

  const user: User = {
    id: generateId("usr"),
    name: trimmedName,
    email: normalizedEmail,
    role: input.role,
    isDemo: Boolean(input.isDemo),
    credentialEnrolled: false,
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO users (id, name, email, role, is_demo, credential_enrolled, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  ).run(
    user.id,
    user.name,
    user.email,
    user.role,
    user.isDemo ? 1 : 0,
    user.createdAt
  );

  return user;
}

export function getUserById(id: string): User | null {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(id) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function getUserByEmail(email: string): User | null {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email.trim().toLowerCase()) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function listUsers(role?: UserRole): User[] {
  const db = getDatabase();
  const rows = (
    role
      ? db
          .prepare("SELECT * FROM users WHERE role = ? ORDER BY created_at ASC")
          .all(role)
      : db.prepare("SELECT * FROM users ORDER BY created_at ASC").all()
  ) as unknown as UserRow[];
  return rows.map(mapUser);
}

export function listDemoUsers(): User[] {
  const db = getDatabase();
  const rows = db
    .prepare("SELECT * FROM users WHERE is_demo = 1 ORDER BY role ASC, created_at ASC")
    .all() as unknown as UserRow[];
  return rows.map(mapUser);
}

export function createSession(
  userId: string,
  ttlMs = 1000 * 60 * 60 * 24 * 7
): { id: string; token: string; expiresAt: string } {
  const db = getDatabase();
  const id = generateId("ses");
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();

  db.prepare(
    `INSERT INTO sessions (id, token_hash, user_id, created_at, expires_at, revoked_at)
     VALUES (?, ?, ?, ?, ?, NULL)`
  ).run(id, tokenHash, userId, now.toISOString(), expiresAt);

  return { id, token, expiresAt };
}

export function getUserBySessionToken(rawToken: string): User | null {
  if (!rawToken) return null;
  const db = getDatabase();
  const tokenHash = hashToken(rawToken);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT u.*
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > ?`
    )
    .get(tokenHash, nowIso) as UserRow | undefined;

  return row ? mapUser(row) : null;
}

export function revokeSessionByToken(rawToken: string): void {
  if (!rawToken) return;
  const db = getDatabase();
  const tokenHash = hashToken(rawToken);
  db.prepare(
    "UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL"
  ).run(new Date().toISOString(), tokenHash);
}

export function revokeAllSessionsForUser(userId: string): void {
  const db = getDatabase();
  db.prepare(
    "UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL"
  ).run(new Date().toISOString(), userId);
}

export function createFacultyInvite(input: {
  email: string;
  createdBy?: string | null;
  expiresInDays?: number;
}): { id: string; rawToken: string; expiresAt: string } {
  const db = getDatabase();
  const id = generateId("finv");
  const rawToken = generateSessionToken();
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + (input.expiresInDays ?? 7) * 24 * 60 * 60 * 1000
  ).toISOString();

  db.prepare(
    `INSERT INTO faculty_invites (id, email, token_hash, created_by, expires_at, used_at, created_at)
     VALUES (?, ?, ?, ?, ?, NULL, ?)`
  ).run(
    id,
    input.email.trim().toLowerCase(),
    tokenHash,
    input.createdBy ?? null,
    expiresAt,
    now.toISOString()
  );

  return { id, rawToken, expiresAt };
}

export function consumeFacultyInvite(
  email: string,
  rawToken: string
): boolean {
  if (!rawToken) return false;
  const db = getDatabase();
  const tokenHash = hashToken(rawToken.trim());
  const normalizedEmail = email.trim().toLowerCase();
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT id FROM faculty_invites
       WHERE token_hash = ?
         AND LOWER(email) = ?
         AND used_at IS NULL
         AND expires_at > ?`
    )
    .get(tokenHash, normalizedEmail, nowIso) as { id: string } | undefined;

  if (!row) return false;

  const res = db
    .prepare("UPDATE faculty_invites SET used_at = ? WHERE id = ? AND used_at IS NULL")
    .run(nowIso, row.id);
  return Number(res.changes) > 0;
}

export function setAppMeta(key: string, value: string): void {
  const db = getDatabase();
  db.prepare(
    `INSERT INTO app_meta (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run(key, value, new Date().toISOString());
}

export function getAppMeta(key: string): string | null {
  const db = getDatabase();
  const row = db
    .prepare("SELECT value FROM app_meta WHERE key = ?")
    .get(key) as { value: string } | undefined;
  return row ? row.value : null;
}
