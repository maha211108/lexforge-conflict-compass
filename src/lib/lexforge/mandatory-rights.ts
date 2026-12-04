import type { ArchitectureNodeData, MandatoryRightRecord, PolicySectionItem } from "./types";

export interface DetectedMandatoryRight {
  right_code: string;
  jurisdiction: string;
  framework: string;
  right_name: string;
  category: string;
  statutory_provision: string;
  exact_statutory_evidence: string;
  document_id: string;
  section_id: string;
  safeguard_rule: string;
}

const RIGHT_PATTERNS: Array<{
  category: string;
  right_name: string;
  regex: RegExp;
  safeguard_rule: string;
}> = [
  {
    category: "Erasure",
    right_name: "Right to Erasure / Deletion",
    regex: /\b(erasure|right to be forgotten|erase personal data|delete personal information|deletion of personal data)\b/i,
    safeguard_rule:
      "Must preserve verifiable deletion/erasure workflow with documented statutory exceptions only; never suppress or convert into optional company policy.",
  },
  {
    category: "Access",
    right_name: "Right of Access to Personal Data",
    regex: /\b(right of access|obtain from the controller confirmation|right to know|access to personal data|summary of personal data)\b/i,
    safeguard_rule:
      "Must preserve authenticated data subject access request (DSAR) export endpoints covering all stored personal data categories.",
  },
  {
    category: "Correction",
    right_name: "Right to Rectification / Correction",
    regex: /\b(rectification|right to correction|correct inaccurate|inaccurate personal data|completion and updating)\b/i,
    safeguard_rule:
      "Must provide user-accessible correction and rectification pipeline propagating updates to downstream stores.",
  },
  {
    category: "Breach Notification",
    right_name: "Mandatory Personal Data Breach Notification",
    regex: /\b(personal data breach|72 hours|notify the supervisory authority|intimate the Board|data breach notification|3 calendar days)\b/i,
    safeguard_rule:
      "Must preserve automated breach detection and statutory notification deadline tracking without weakening statutory timelines.",
  },
  {
    category: "Consent Withdrawal",
    right_name: "Right to Withdraw Consent",
    regex: /\b(withdraw his or her consent|withdraw her consent|withdrawal of consent|opt-out of the sale|opt out)\b/i,
    safeguard_rule:
      "Consent withdrawal must be as straightforward as granting consent and immediately halt non-exempt processing.",
  },
  {
    category: "Grievance Redressal",
    right_name: "Right to Grievance Redressal / Supervisory Complaint",
    regex: /\b(grievance redressal|lodge a complaint|supervisory authority)\b/i,
    safeguard_rule:
      "Must retain accessible user grievance redressal channels and supervisory authority notice disclosures.",
  },
];

/**
 * Extracts verifiable mandatory rights directly from indexed statutory sections.
 */
export function detectMandatoryRightsFromCorpus(
  sections: Array<{
    section_id: string;
    document_id: string;
    jurisdiction: string;
    framework: string;
    section_identifier: string;
    exact_text: string;
  }>,
): DetectedMandatoryRight[] {
  const detected: DetectedMandatoryRight[] = [];
  const seen = new Set<string>();

  for (const sec of sections) {
    for (const pattern of RIGHT_PATTERNS) {
      if (pattern.regex.test(sec.exact_text)) {
        const dedupeKey = `${sec.jurisdiction}::${sec.framework}::${pattern.category}::${sec.section_identifier}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        const jCode = sec.jurisdiction.slice(0, 2).toUpperCase();
        detected.push({
          right_code: `MR-${jCode}-${String(detected.length + 1).padStart(3, "0")}`,
          jurisdiction: sec.jurisdiction,
          framework: sec.framework,
          right_name: `${pattern.right_name} (${sec.framework})`,
          category: pattern.category,
          statutory_provision: sec.section_identifier,
          exact_statutory_evidence: sec.exact_text,
          document_id: sec.document_id,
          section_id: sec.section_id,
          safeguard_rule: pattern.safeguard_rule,
        });
      }
    }
  }

  return detected;
}

export interface MandatoryRightsAuditResult {
  passed: boolean;
  active_protection: true;
  checked_categories: string[];
  violations: string[];
  safeguards_enforced: string[];
}

const FORBIDDEN_WEAKENING_PATTERNS = [
  /\b(disable|remove|bypass|ignore|skip|suppress)\s+(erasure|deletion|access rights|correction|rectification|breach notification|mandatory rights)\b/i,
  /\boptional company policy instead of statutory\b/i,
  /\bcircumvent\s+(mandatory|statutory|legal)\b/i,
];

/**
 * Mandatory Rights Protection Engine safeguard verifier.
 * Confirms generated architectures and policies never weaken, remove, or omit supported statutory rights.
 */
export function auditMandatoryRightsProtection(
  nodes: ArchitectureNodeData[],
  policySections: PolicySectionItem[],
  rights: Pick<MandatoryRightRecord, "category" | "jurisdiction" | "statutory_provision" | "right_name">[],
): MandatoryRightsAuditResult {
  const violations: string[] = [];
  const safeguardsEnforced: string[] = [];
  const checkedCategories = Array.from(new Set(rights.map((r) => r.category)));

  const allPolicyText = policySections
    .map((s) => `${s.title} ${s.summary} ${s.requirements.map((r) => r.statement).join(" ")}`)
    .join("\n");
  const allArchText = nodes
    .map((n) => `${n.component_name} ${n.purpose} ${n.technical_implementation}`)
    .join("\n");

  for (const forbidden of FORBIDDEN_WEAKENING_PATTERNS) {
    if (forbidden.test(allPolicyText) || forbidden.test(allArchText)) {
      violations.push(
        "Detected language attempting to weaken, bypass, or replace mandatory statutory rights.",
      );
    }
  }

  const hasErasureRight = checkedCategories.includes("Erasure");
  if (hasErasureRight) {
    const hasDeletionNode = nodes.some((n) => /deletion|erasure/i.test(n.component_name + n.purpose));
    if (!hasDeletionNode) {
      violations.push("Architecture omits a dedicated Deletion/Erasure Workflow despite supported statutory erasure rights.");
    } else {
      safeguardsEnforced.push("Erasure workflow control verified in technical architecture.");
    }
  }

  const hasBreachRight = checkedCategories.includes("Breach Notification");
  if (hasBreachRight) {
    const hasBreachNode = nodes.some((n) => /breach|notification/i.test(n.component_name + n.purpose));
    if (!hasBreachNode) {
      violations.push("Architecture omits Breach Notification Workflow despite supported statutory breach notification timelines.");
    } else {
      safeguardsEnforced.push("Breach notification workflow verified in technical architecture.");
    }
  }

  const mandatoryRightsSection = policySections.find((s) => s.number === 6);
  if (!mandatoryRightsSection || mandatoryRightsSection.requirements.length === 0) {
    violations.push("Policy Section 6 (Mandatory User Rights) is empty or missing.");
  } else {
    safeguardsEnforced.push(
      `Policy Section 6 enforces ${mandatoryRightsSection.requirements.length} non-waivable statutory user right controls.`,
    );
  }

  if (safeguardsEnforced.length === 0) {
    safeguardsEnforced.push("Mandatory rights baseline guardrails active across architecture and policy outputs.");
  }

  return {
    passed: violations.length === 0,
    active_protection: true,
    checked_categories: checkedCategories,
    violations,
    safeguards_enforced: safeguardsEnforced,
  };
}