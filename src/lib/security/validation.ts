import { EVIDENCE_TYPE_META, type EvidenceType } from "@/types/contributions";

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates clean, relative local proof asset paths under `/proof/...` or `/proof/...`.
 * Blocks traversal (`..`), backslashes, double slashes, and unexpected protocols.
 */
export function isSafeLocalProofPath(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/proof/") && !trimmed.startsWith("/proof/")) {
    return false;
  }
  if (
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.includes("//")
  ) {
    return false;
  }
  return /^\/proofs?\/[a-zA-Z0-9._-]+$/.test(trimmed);
}

export function isSafeEvidenceReference(raw: string): boolean {
  return isSafeHttpUrl(raw) || isSafeLocalProofPath(raw);
}

export function isValidEvidenceType(value: unknown): value is EvidenceType {
  return typeof value === "string" && value in EVIDENCE_TYPE_META;
}

export function sanitizeEvidenceUrl(
  raw?: string | null
): { valid: boolean; value: string | null; error?: string } {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) {
    return { valid: true, value: null };
  }
  if (trimmed.length > 2048) {
    return {
      valid: false,
      value: null,
      error: "Evidence URL must be 2048 characters or fewer.",
    };
  }
  if (!isSafeEvidenceReference(trimmed)) {
    return {
      valid: false,
      value: null,
      error: "Evidence URL must start with https://, http://, or /proof/.",
    };
  }
  return { valid: true, value: trimmed };
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function clampText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

export function sanitizeDomainList(
  raw: unknown,
  allowedDomains?: string[],
  maxItems = 20,
  maxLen = 40
): string[] {
  if (!Array.isArray(raw)) return [];
  const allowedSet = allowedDomains
    ? new Set(allowedDomains.map((d) => d.trim()))
    : null;
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") continue;
    const clean = item.trim().slice(0, maxLen);
    if (!clean || seen.has(clean)) continue;
    if (allowedSet && !allowedSet.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= maxItems) break;
  }
  return result;
}

/**
 * Explicit demo mode control.
 * - Enabled by default for local & hackathon walkthroughs unless explicitly turned off.
 * - Set GROUPPROOF_DEMO_MODE=false in locked-down production deployments to disable demo accounts.
 */
export function isDemoModeEnabled(): boolean {
  if (process.env.GROUPPROOF_DEMO_MODE === "false") return false;
  return true;
}
