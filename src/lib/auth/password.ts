import crypto from "node:crypto";

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

export interface PasswordHashResult {
  hash: string;
  salt: string;
}

/**
 * Hashes a password with Node built-in scrypt and a per-user random salt.
 */
export function hashPassword(password: string): PasswordHashResult {
  const salt = crypto.randomBytes(SALT_BYTES).toString("hex");
  const derived = crypto.scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return { hash: derived, salt };
}

/**
 * Constant-time password verification against a stored scrypt hash and salt.
 */
export function verifyPassword(
  password: string,
  storedHash: string | null | undefined,
  storedSalt: string | null | undefined
): boolean {
  if (!password || !storedHash || !storedSalt) return false;
  try {
    const expected = Buffer.from(storedHash, "hex");
    const actual = crypto.scryptSync(password, storedSalt, expected.length);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (password.length > 128) {
    return "Password must be 128 characters or fewer.";
  }
  return null;
}

export function safeSecretEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
