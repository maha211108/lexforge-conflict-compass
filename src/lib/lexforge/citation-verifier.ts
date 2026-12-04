import type { EvidenceStatus } from "./types";
import { INSUFFICIENT_EVIDENCE_LABEL } from "./types";

export interface CorpusPassageSource {
  document_id: string;
  section_id: string;
  document_title: string;
  jurisdiction: string;
  framework: string;
  document_version: string;
  section_identifier: string;
  exact_text: string;
  page_number: number | null;
}

export interface CandidateCitation {
  document_id?: string | null;
  section_id?: string | null;
  section_identifier: string;
  quoted_text: string;
  claim: string;
  interpretation?: string;
}

export interface VerificationResult {
  document_id: string | null;
  section_id: string | null;
  document_title: string;
  jurisdiction: string;
  framework: string;
  document_version: string;
  section_identifier: string;
  page_number: number | null;
  quoted_text: string;
  claim: string;
  interpretation: string;
  verification_status: EvidenceStatus;
  verification_notes: string;
  exact_match: boolean;
}

/**
 * Normalizes whitespace only for deterministic comparison, preserving original punctuation and wording.
 */
export function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts meaningful legal keywords (>3 chars) to confirm claim alignment with passage text.
 */
function extractSignificantTokens(text: string): string[] {
  const stopwords = new Set([
    "that", "this", "with", "from", "have", "shall", "must", "under", "their",
    "which", "such", "when", "where", "other", "into", "been", "being", "about",
    "without", "within", "before", "after", "above", "below", "between", "through",
    "during", "including", "pursuant", "accordance", "thereof", "herein", "section",
    "article", "clause", "rule", "paragraph",
  ]);
  return Array.from(
    new Set(
      normalizeWhitespace(text)
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 3 && !stopwords.has(t)),
    ),
  );
}

function computeClaimSupportRatio(claim: string, sourceText: string): number {
  const claimTokens = extractSignificantTokens(claim);
  if (claimTokens.length === 0) return 0;
  const sourceLower = normalizeWhitespace(sourceText).toLowerCase();
  let matched = 0;
  for (const token of claimTokens) {
    if (sourceLower.includes(token)) matched += 1;
  }
  return matched / claimTokens.length;
}

/**
 * Programmatic Strict Citation Verification Engine.
 *
 * A statutory quotation can be marked "Verified" ONLY when:
 * 1. Its source document exists in the corpus.
 * 2. Its passage exists in the corpus.
 * 3. Its section identifier is traceable to the matched section.
 * 4. Its quotation matches the stored original text exactly (whitespace-normalized).
 * 5. The associated claim is supported by the retrieved passage.
 */
export function verifyCitationAgainstCorpus(
  candidate: CandidateCitation,
  corpusPassages: CorpusPassageSource[],
): VerificationResult {
  const interpretation = candidate.interpretation?.trim() ?? "";

  if (corpusPassages.length === 0) {
    return {
      document_id: null,
      section_id: null,
      document_title: "No corpus document available",
      jurisdiction: "Unresolved",
      framework: "Unresolved",
      document_version: "N/A",
      section_identifier: candidate.section_identifier || "Unresolved",
      page_number: null,
      quoted_text: INSUFFICIENT_EVIDENCE_LABEL,
      claim: candidate.claim,
      interpretation,
      verification_status: "Insufficient Corpus",
      verification_notes:
        "Configured regulatory corpus contains no indexed passages matching this requirement.",
      exact_match: false,
    };
  }

  // 1. Locate exact passage by section_id first, then by document_id + section_identifier, then by section_identifier
  let matchedPassage: CorpusPassageSource | undefined;
  if (candidate.section_id) {
    matchedPassage = corpusPassages.find((p) => p.section_id === candidate.section_id);
  }
  if (!matchedPassage && candidate.document_id && candidate.section_identifier) {
    const normId = normalizeWhitespace(candidate.section_identifier).toLowerCase();
    matchedPassage = corpusPassages.find(
      (p) =>
        p.document_id === candidate.document_id &&
        normalizeWhitespace(p.section_identifier).toLowerCase() === normId,
    );
  }
  if (!matchedPassage && candidate.section_identifier) {
    const normId = normalizeWhitespace(candidate.section_identifier).toLowerCase();
    matchedPassage = corpusPassages.find(
      (p) => normalizeWhitespace(p.section_identifier).toLowerCase() === normId,
    );
  }

  if (!matchedPassage) {
    return {
      document_id: null,
      section_id: null,
      document_title: "Unverified Source",
      jurisdiction: "Unresolved",
      framework: "Unresolved",
      document_version: "N/A",
      section_identifier: candidate.section_identifier || "Unresolved",
      page_number: null,
      quoted_text: INSUFFICIENT_EVIDENCE_LABEL,
      claim: candidate.claim,
      interpretation,
      verification_status: "Unsupported",
      verification_notes:
        "Referenced statutory section identifier does not exist in the configured legal corpus. Claim rejected.",
      exact_match: false,
    };
  }

  // 2. Programmatic exact-text verification (normalize whitespace only for comparison)
  const normQuote = normalizeWhitespace(candidate.quoted_text);
  const normOriginal = normalizeWhitespace(matchedPassage.exact_text);
  const isExactSubstring = normQuote.length >= 12 && normOriginal.includes(normQuote);
  const sectionIdMatches =
    normalizeWhitespace(candidate.section_identifier).toLowerCase() ===
    normalizeWhitespace(matchedPassage.section_identifier).toLowerCase();

  if (!isExactSubstring || !sectionIdMatches) {
    return {
      document_id: matchedPassage.document_id,
      section_id: matchedPassage.section_id,
      document_title: matchedPassage.document_title,
      jurisdiction: matchedPassage.jurisdiction,
      framework: matchedPassage.framework,
      document_version: matchedPassage.document_version,
      section_identifier: matchedPassage.section_identifier,
      page_number: matchedPassage.page_number,
      // Always retain and display the stored original quotation unchanged
      quoted_text: matchedPassage.exact_text,
      claim: candidate.claim,
      interpretation,
      verification_status: "Citation Mismatch",
      verification_notes: !isExactSubstring
        ? "Candidate quotation did not match the stored statutory text verbatim; original stored passage displayed instead."
        : "Section identifier mismatch against stored corpus passage.",
      exact_match: false,
    };
  }

  // 3. Verify claim alignment against stored passage
  const supportRatio = computeClaimSupportRatio(candidate.claim, matchedPassage.exact_text);
  if (supportRatio < 0.12) {
    return {
      document_id: matchedPassage.document_id,
      section_id: matchedPassage.section_id,
      document_title: matchedPassage.document_title,
      jurisdiction: matchedPassage.jurisdiction,
      framework: matchedPassage.framework,
      document_version: matchedPassage.document_version,
      section_identifier: matchedPassage.section_identifier,
      page_number: matchedPassage.page_number,
      quoted_text: matchedPassage.exact_text,
      claim: candidate.claim,
      interpretation,
      verification_status: "Partially Supported",
      verification_notes:
        "Quotation verified verbatim against corpus, but claim introduces terms requiring legal counsel review.",
      exact_match: true,
    };
  }

  return {
    document_id: matchedPassage.document_id,
    section_id: matchedPassage.section_id,
    document_title: matchedPassage.document_title,
    jurisdiction: matchedPassage.jurisdiction,
    framework: matchedPassage.framework,
    document_version: matchedPassage.document_version,
    section_identifier: matchedPassage.section_identifier,
    page_number: matchedPassage.page_number,
    quoted_text: matchedPassage.exact_text,
    claim: candidate.claim,
    interpretation,
    verification_status: "Verified",
    verification_notes:
      "Source document, section identifier, verbatim statutory text, and claim alignment verified programmatically.",
    exact_match: true,
  };
}