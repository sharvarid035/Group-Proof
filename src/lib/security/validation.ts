export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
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
  if (!isSafeHttpUrl(trimmed)) {
    return {
      valid: false,
      value: null,
      error: "Evidence URL must start with https:// or http://.",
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
 * - Production: OFF unless GROUPPROOF_DEMO_MODE === "true" is explicitly set.
 * - Development / tests: ON unless GROUPPROOF_DEMO_MODE === "false".
 */
export function isDemoModeEnabled(): boolean {
  if (process.env.GROUPPROOF_DEMO_MODE === "true") return true;
  if (process.env.GROUPPROOF_DEMO_MODE === "false") return false;
  return process.env.NODE_ENV !== "production";
}
