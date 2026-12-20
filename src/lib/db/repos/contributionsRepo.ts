import type {
  Contribution,
  EvidenceType,
  PeerConfirmation,
} from "@/types/contributions";
import { EVIDENCE_TYPE_META } from "@/types/contributions";
import type { UserRole } from "@/types/core";
import { generateId } from "@/lib/auth/tokens";
import { getDatabase } from "../sqlite";

export interface CreateContributionInput {
  projectId: string;
  authorId: string;
  title: string;
  description: string;
  domain: string;
  evidenceType: EvidenceType;
  evidenceUrl?: string | null;
  coContributorIds?: string[];
  aiClassification?: Contribution["aiClassification"];
  createdAt?: string;
}

type ContributionRow = {
  id: string;
  project_id: string;
  author_id: string;
  author_name: string;
  title: string;
  description: string;
  domain: string;
  evidence_type: EvidenceType;
  evidence_url: string | null;
  is_invisible_work: number;
  ai_classification_json: string | null;
  created_at: string;
};

function safeParseAiClassification(
  raw: string | null
): Contribution["aiClassification"] {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Contribution["aiClassification"];
  } catch {
    return null;
  }
}

function hydrateContributions(rows: ContributionRow[]): Contribution[] {
  if (rows.length === 0) return [];
  const db = getDatabase();
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(", ");

  const coRows = db
    .prepare(
      `SELECT cc.contribution_id, cc.user_id, u.name AS user_name
       FROM contribution_co_contributors cc
       INNER JOIN users u ON u.id = cc.user_id
       WHERE cc.contribution_id IN (${placeholders})`
    )
    .all(...ids) as {
    contribution_id: string;
    user_id: string;
    user_name: string;
  }[];

  const reviewRows = db
    .prepare(
      `SELECT pr.id, pr.contribution_id, pr.user_id, u.name AS user_name,
              pr.status, pr.note, pr.is_confidential, pr.created_at
       FROM peer_confirmations pr
       INNER JOIN users u ON u.id = pr.user_id
       WHERE pr.contribution_id IN (${placeholders})
       ORDER BY pr.created_at ASC`
    )
    .all(...ids) as {
    id: string;
    contribution_id: string;
    user_id: string;
    user_name: string;
    status: "confirm" | "flag";
    note: string | null;
    is_confidential: number;
    created_at: string;
  }[];

  const coByContrib = new Map<string, { userId: string; userName: string }[]>();
  for (const row of coRows) {
    const list = coByContrib.get(row.contribution_id) ?? [];
    list.push({ userId: row.user_id, userName: row.user_name });
    coByContrib.set(row.contribution_id, list);
  }

  const reviewsByContrib = new Map<string, PeerConfirmation[]>();
  for (const row of reviewRows) {
    const list = reviewsByContrib.get(row.contribution_id) ?? [];
    list.push({
      id: row.id,
      contributionId: row.contribution_id,
      userId: row.user_id,
      userName: row.user_name,
      status: row.status,
      note: row.note,
      isConfidential: Boolean(row.is_confidential),
      createdAt: row.created_at,
    });
    reviewsByContrib.set(row.contribution_id, list);
  }

  return rows.map((r) => ({
    id: r.id,
    projectId: r.project_id,
    authorId: r.author_id,
    authorName: r.author_name,
    title: r.title,
    description: r.description,
    domain: r.domain,
    evidenceType: r.evidence_type,
    evidenceUrl: r.evidence_url,
    isInvisibleWork: Boolean(r.is_invisible_work),
    coContributors: coByContrib.get(r.id) ?? [],
    aiClassification: safeParseAiClassification(r.ai_classification_json),
    confirmations: reviewsByContrib.get(r.id) ?? [],
    createdAt: r.created_at,
  }));
}

/**
 * Strips confidential peer flags/notes when returning contributions to non-faculty users,
 * except allowing the reviewer who submitted their own confidential flag to see it.
 */
export function filterConfirmationsForViewer(
  contributions: Contribution[],
  viewerRole: UserRole,
  viewerId: string
): Contribution[] {
  if (viewerRole === "teacher") return contributions;
  return contributions.map((c) => ({
    ...c,
    confirmations: c.confirmations.filter(
      (r) => !r.isConfidential || r.userId === viewerId
    ),
  }));
}

export function listContributions(projectId: string): Contribution[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT c.*, u.name AS author_name
       FROM contributions c
       INNER JOIN users u ON u.id = c.author_id
       WHERE c.project_id = ?
       ORDER BY c.created_at DESC`
    )
    .all(projectId) as ContributionRow[];

  return hydrateContributions(rows);
}

export function getContributionById(contributionId: string): Contribution | null {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT c.*, u.name AS author_name
       FROM contributions c
       INNER JOIN users u ON u.id = c.author_id
       WHERE c.id = ?`
    )
    .all(contributionId) as ContributionRow[];

  return hydrateContributions(rows)[0] ?? null;
}

export function createContribution(input: CreateContributionInput): Contribution {
  const db = getDatabase();
  const id = generateId("ctr");
  const createdAt = input.createdAt ?? new Date().toISOString();
  const meta = EVIDENCE_TYPE_META[input.evidenceType];
  const isInvisibleWork = meta ? meta.isInvisibleWork : false;

  db.prepare(
    `INSERT INTO contributions (
      id, project_id, author_id, title, description, domain,
      evidence_type, evidence_url, is_invisible_work, ai_classification_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.projectId,
    input.authorId,
    input.title.trim(),
    input.description.trim(),
    input.domain.trim(),
    input.evidenceType,
    input.evidenceUrl?.trim() || null,
    isInvisibleWork ? 1 : 0,
    input.aiClassification ? JSON.stringify(input.aiClassification) : null,
    createdAt
  );

  const uniqueCoContributors = Array.from(
    new Set(
      (input.coContributorIds ?? []).filter(
        (uid) => uid && uid !== input.authorId
      )
    )
  );

  for (const coId of uniqueCoContributors) {
    db.prepare(
      "INSERT OR IGNORE INTO contribution_co_contributors (contribution_id, user_id) VALUES (?, ?)"
    ).run(id, coId);
  }

  return getContributionById(id)!;
}

export function upsertPeerConfirmation(input: {
  contributionId: string;
  userId: string;
  status: "confirm" | "flag";
  note?: string | null;
  isConfidential?: boolean;
}): PeerConfirmation[] {
  const db = getDatabase();
  const now = new Date().toISOString();
  const isConf = input.status === "flag" && input.isConfidential ? 1 : 0;

  const existing = db
    .prepare(
      "SELECT id FROM peer_confirmations WHERE contribution_id = ? AND user_id = ?"
    )
    .get(input.contributionId, input.userId) as { id: string } | undefined;

  if (existing) {
    db.prepare(
      `UPDATE peer_confirmations
       SET status = ?, note = ?, is_confidential = ?, created_at = ?
       WHERE id = ?`
    ).run(input.status, input.note?.trim() || null, isConf, now, existing.id);
  } else {
    db.prepare(
      `INSERT INTO peer_confirmations (id, contribution_id, user_id, status, note, is_confidential, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      generateId("rev"),
      input.contributionId,
      input.userId,
      input.status,
      input.note?.trim() || null,
      isConf,
      now
    );
  }

  const updated = getContributionById(input.contributionId);
  return updated?.confirmations ?? [];
}

export function removePeerConfirmation(
  contributionId: string,
  userId: string
): PeerConfirmation[] {
  const db = getDatabase();
  db.prepare(
    "DELETE FROM peer_confirmations WHERE contribution_id = ? AND user_id = ?"
  ).run(contributionId, userId);

  const updated = getContributionById(contributionId);
  return updated?.confirmations ?? [];
}
