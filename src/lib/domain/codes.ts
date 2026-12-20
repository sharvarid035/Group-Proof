import {
  generateId,
  generateSecureInviteCode,
} from "@/lib/auth/tokens";

export { generateId };

/**
 * Compatibility helper retained for repository callers.
 * Uses 8-character CSPRNG codes instead of 4-digit numeric codes.
 */
export function generateInviteCode(prefix: "GP" | "TCH"): string {
  return generateSecureInviteCode(prefix);
}

export function generateNumericInviteCode(prefix: "GP" | "TCH"): string {
  return generateSecureInviteCode(prefix);
}
