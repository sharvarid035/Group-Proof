import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { classifyContribution } from "@/lib/ai/gemini";
import {
  clampText,
  sanitizeDomainList,
  sanitizeEvidenceUrl,
} from "@/lib/security/validation";
import { checkRateLimit } from "@/lib/security/rateLimit";

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (auth.error) {
    return NextResponse.json(
      { error: auth.error.message },
      { status: auth.error.status }
    );
  }

  const limit = checkRateLimit(`ai:classify:${auth.user.id}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Classification rate limit reached. Please wait a moment." },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    title?: unknown;
    description?: unknown;
    availableDomains?: unknown;
    evidenceUrl?: unknown;
  } | null;

  const title = clampText(body?.title, 180);
  const description = clampText(body?.description, 2000);
  if (!title && !description) {
    return NextResponse.json(
      { error: "Provide a title or description to classify." },
      { status: 400 }
    );
  }

  const urlCheck = sanitizeEvidenceUrl(
    typeof body?.evidenceUrl === "string" ? body.evidenceUrl : null
  );
  const availableDomains = sanitizeDomainList(body?.availableDomains, undefined, 20, 40);

  const result = await classifyContribution({
    title,
    description,
    availableDomains:
      availableDomains.length > 0
        ? availableDomains
        : ["Coding", "Research", "Documentation", "Testing"],
    evidenceUrl: urlCheck.valid ? urlCheck.value : null,
  });

  return NextResponse.json({ classification: result });
}
