import { EVIDENCE_TYPE_META, type Contribution } from "@/types/contributions";
import { isSafeEvidenceReference, isSafeHttpUrl } from "@/lib/security/validation";

export interface DerivedProofDetails {
  badgeLabel: string;
  isDemoArtifact: boolean;
  isExternalUrl: boolean;
  isLocalFile: boolean;
  isDownloadableDoc: boolean;
  previewImageUrl: string | null;
  safeUrl: string | null;
  repoName?: string;
  platformName?: string;
  fileName?: string;
  excerptTitle?: string;
  excerptBody?: string;
  excerptHighlights?: string[];
  hardwareSpecs?: string[];
}

const DEMO_ARTIFACT_URLS = new Set([
  "https://github.com/sharvarid035/DataScience_cybercrime",
  "/proof/energy-management-in-india.docx",
  "/proof/energy-management-in-india.docx",
  "https://canva.link/4jz4v8qbu7xjbdm",
  "/proof/iot-hardware-prototype.jpeg",
  "/proof/iot-hardware-prototype.jpeg",
]);

function parseGithubRepoSlug(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes("github.com")) return undefined;
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}/${parts[1]}`;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function deriveProofDetails(item: Contribution): DerivedProofDetails {
  const meta = EVIDENCE_TYPE_META[item.evidenceType];
  const rawUrl = item.evidenceUrl?.trim() ?? "";
  const safeUrl = rawUrl && isSafeEvidenceReference(rawUrl) ? rawUrl : null;
  const isExternalUrl = Boolean(safeUrl && isSafeHttpUrl(safeUrl));
  const isLocalFile = Boolean(safeUrl && !isExternalUrl);
  const lowerUrl = rawUrl.toLowerCase();
  const isImageAsset =
    /\.(jpe?g|png|webp)(\?.*)?$/.test(lowerUrl) ||
    item.evidenceType === "hardware_observation";
  const isDocxAsset =
    lowerUrl.endsWith(".docx") || item.evidenceType === "doc_citation";
  const isDemoArtifact = Boolean(rawUrl && DEMO_ARTIFACT_URLS.has(rawUrl));

  let badgeLabel = meta?.shortLabel ?? item.evidenceType;
  if (lowerUrl.includes("canva.") || item.evidenceType === "design_link") {
    badgeLabel = "Canva";
  } else if (isDocxAsset) {
    badgeLabel = ".DOCX";
  } else if (
    item.evidenceType === "github_commit" ||
    (lowerUrl.includes("github.com") && !lowerUrl.includes("/pull/"))
  ) {
    badgeLabel = "GitHub";
  } else if (item.evidenceType === "hardware_observation") {
    badgeLabel = "Hardware / IoT";
  }

  const fileName = isLocalFile && safeUrl ? safeUrl.split("/").pop() : undefined;
  const repoName = safeUrl ? parseGithubRepoSlug(safeUrl) : undefined;
  const platformName = lowerUrl.includes("canva.")
    ? "Canva"
    : lowerUrl.includes("github.com")
    ? "GitHub"
    : lowerUrl.includes("youtu")
    ? "YouTube"
    : lowerUrl.includes("docs.google.com")
    ? "Google Docs"
    : undefined;

  // Enriched inspection metadata for real document & hardware artifacts
  let excerptTitle: string | undefined;
  let excerptBody: string | undefined;
  let excerptHighlights: string[] | undefined;
  let hardwareSpecs: string[] | undefined;

  if (
    lowerUrl.includes("energy-management-in-india.docx") ||
    item.title.toLowerCase().includes("bee")
  ) {
    excerptTitle = "Verified Document Citation & Policy Excerpt";
    excerptBody =
      "Covers India's Energy Conservation Act (2001), the Bureau of Energy Efficiency (BEE, established March 1, 2002), Standards & Labeling across 21 appliance categories (8 mandatory, 13 voluntary), PAT & CCTS market mechanisms, smart metering, IoT demand-side controls, and renewable integration bottlenecks.";
    excerptHighlights = [
      "Framework: Energy Conservation Act (2001) & BEE (est. March 1, 2002)",
      "Standards & Labeling: 21 categories (8 mandatory, 13 voluntary)",
      "Mechanisms: PAT cycles & Carbon Credit Trading Scheme (CCTS)",
      "Grid Ops: Smart meters, IoT demand-side load controls, renewable integration bottlenecks",
    ];
  } else if (isDocxAsset) {
    excerptTitle = "Document Proof Summary";
    excerptBody = item.description;
  }

  if (
    lowerUrl.includes("iot-hardware-prototype") ||
    item.evidenceType === "hardware_observation"
  ) {
    hardwareSpecs = [
      "Power supply: 9V battery rail with snap connector",
      "Components: Multi-LED indicator bank, current-limiting resistors, decoupling capacitor, jumper leads",
      "Verification: Confirms signal & status indicator routing on breadboard prior to enclosure integration",
    ];
  }

  const previewImageUrl =
    isImageAsset && safeUrl && /\.(jpe?g|png|webp)(\?.*)?$/i.test(safeUrl)
      ? safeUrl
      : null;

  return {
    badgeLabel,
    isDemoArtifact,
    isExternalUrl,
    isLocalFile,
    isDownloadableDoc: Boolean(isLocalFile && lowerUrl.endsWith(".docx")),
    previewImageUrl,
    safeUrl,
    repoName,
    platformName,
    fileName,
    excerptTitle,
    excerptBody,
    excerptHighlights,
    hardwareSpecs,
  };
}
