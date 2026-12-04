import type {
  ArchitectureEdgeData,
  ArchitectureNodeData,
  ConflictSeverity,
  ConflictType,
  EvidenceStatus,
  NewAnalysisInput,
  PolicySectionItem,
} from "./types";
import { INSUFFICIENT_EVIDENCE_LABEL } from "./types";
import type { CorpusPassageSource } from "./citation-verifier";

export interface DraftConflict {
  title: string;
  jurisdiction_a: string;
  jurisdiction_b: string;
  framework_a: string;
  framework_b: string;
  provision_a: string;
  provision_b: string;
  exact_quotation_a: string;
  exact_quotation_b: string;
  evidence_id_a: string | null;
  evidence_id_b: string | null;
  obligation_a: string;
  obligation_b: string;
  conflict_explanation: string;
  applicability_assumptions: string;
  exceptions: string;
  simultaneous_compliance_assessment: string;
  conflict_type: ConflictType;
  severity: ConflictSeverity;
  evidence_status: EvidenceStatus;
  proposed_technical_workaround: string;
  remaining_uncertainty: string;
  human_review_requirement: string;
}

export interface VerifiedEvidenceInput {
  id: string;
  document_id: string | null;
  section_id: string | null;
  document_title: string;
  jurisdiction: string;
  framework: string;
  section_identifier: string;
  quoted_text: string;
  claim: string;
  verification_status: EvidenceStatus;
}

/**
 * Deterministic statutory conflict analyzer used directly or as structured grounding alongside Gemini.
 * Never classifies two obligations as a proven Direct Conflict merely because they differ.
 */
export function detectStatutoryConflicts(
  input: NewAnalysisInput,
  evidence: VerifiedEvidenceInput[],
): DraftConflict[] {
  const verified = evidence.filter((e) => e.verification_status === "Verified" || e.verification_status === "Partially Supported");
  if (verified.length < 2) {
    if (verified.length === 0) {
      return [
        {
          title: "Insufficient Corpus Coverage for Cross-Jurisdictional Conflict Analysis",
          jurisdiction_a: input.jurisdictions[0] ?? "Unspecified",
          jurisdiction_b: input.jurisdictions[1] ?? input.jurisdictions[0] ?? "Unspecified",
          framework_a: input.selected_frameworks[0] ?? "None Indexed",
          framework_b: input.selected_frameworks[1] ?? "None Indexed",
          provision_a: "Unresolved",
          provision_b: "Unresolved",
          exact_quotation_a: INSUFFICIENT_EVIDENCE_LABEL,
          exact_quotation_b: INSUFFICIENT_EVIDENCE_LABEL,
          evidence_id_a: null,
          evidence_id_b: null,
          obligation_a: "No verified statutory provision retrieved for Jurisdiction A.",
          obligation_b: "No verified statutory provision retrieved for Jurisdiction B.",
          conflict_explanation:
            "The configured regulatory corpus does not contain enough matching statutory provisions across the selected jurisdictions to establish or rule out a conflict.",
          applicability_assumptions: "Requires uploading applicable legislation into Regulatory Corpus.",
          exceptions: "Not determinable without statutory text.",
          simultaneous_compliance_assessment: "Cannot be assessed until authoritative corpus documents are indexed.",
          conflict_type: "Insufficient Evidence",
          severity: "No Established Conflict",
          evidence_status: "Insufficient Corpus",
          proposed_technical_workaround:
            "Upload authoritative statutory texts for each target jurisdiction and re-run analysis before engineering design lock.",
          remaining_uncertainty: "Complete statutory coverage is missing for selected jurisdictions.",
          human_review_requirement: "Qualified legal counsel must supply applicable statutes and validate scope.",
        },
      ];
    }
    return [];
  }

  const conflicts: DraftConflict[] = [];
  const usedPairs = new Set<string>();
  const featureContext = `${input.feature.detailed_description} ${input.feature.cross_border_transfers} ${input.feature.retention_requirements} ${input.feature.storage_locations.join(" ")}`.toLowerCase();

  const findByPattern = (regex: RegExp, excludeJurisdiction?: string) =>
    verified.find(
      (e) =>
        regex.test(`${e.section_identifier} ${e.quoted_text}`) &&
        (!excludeJurisdiction || e.jurisdiction !== excludeJurisdiction),
    );

  // Rule 1: Erasure Right vs Mandatory Financial / Legal Retention across different jurisdictions
  const erasureEv = findByPattern(/\b(erasure|right to be forgotten|erase personal data|delete.*personal information)\b/i);
  const retentionEv = findByPattern(/\b(retain.*five years|period of five years|retain.*record|mandatory.*retention)\b/i, erasureEv?.jurisdiction);
  if (erasureEv && retentionEv) {
    const pairKey = [erasureEv.id, retentionEv.id].sort().join("::");
    usedPairs.add(pairKey);
    const isEuVsNonEu = erasureEv.jurisdiction === "European Union" && retentionEv.jurisdiction !== "European Union";
    conflicts.push({
      title: `Statutory Erasure Mandate (${erasureEv.framework}) vs. Mandatory Retention (${retentionEv.framework})`,
      jurisdiction_a: erasureEv.jurisdiction,
      jurisdiction_b: retentionEv.jurisdiction,
      framework_a: erasureEv.framework,
      framework_b: retentionEv.framework,
      provision_a: erasureEv.section_identifier,
      provision_b: retentionEv.section_identifier,
      exact_quotation_a: erasureEv.quoted_text,
      exact_quotation_b: retentionEv.quoted_text,
      evidence_id_a: erasureEv.id,
      evidence_id_b: retentionEv.id,
      obligation_a: `Erase personal data without undue delay upon valid data subject request or consent withdrawal (${erasureEv.section_identifier}).`,
      obligation_b: `Retain specified transaction/funds transfer records for the statutory 5-year retention period (${retentionEv.section_identifier}).`,
      conflict_explanation: isEuVsNonEu
        ? "GDPR Art. 17(3)(b) legal-obligation exceptions recognize Union or Member State law, not third-country retention statutes such as US federal BSA recordkeeping. Simultaneous full erasure and 5-year plain-text retention of overlapping EU/US transaction subjects creates a direct legal conflict."
        : "An erasure request under one framework interacts directly with mandatory statutory retention requirements in another jurisdiction for overlapping transaction records.",
      applicability_assumptions:
        "Applies when the same data subject executes covered transactions (e.g., >= $3,000 funds transmittal) subject to both frameworks and submits an erasure request during the 5-year window.",
      exceptions:
        "GDPR Art. 17(3) permits retention for EU/Member State statutory obligations or establishment/exercise/defence of legal claims; BSA applies only to covered financial institutions and covered transfer thresholds.",
      simultaneous_compliance_assessment:
        "Simultaneous literal compliance (immediate total deletion + 5-year accessible retention of identical personal records) is not possible without architectural segregation and legal-basis scoping.",
      conflict_type: isEuVsNonEu ? "Direct Conflict" : "Conditional Conflict",
      severity: "Critical",
      evidence_status:
        erasureEv.verification_status === "Verified" && retentionEv.verification_status === "Verified"
          ? "Verified"
          : "Partially Supported",
      proposed_technical_workaround:
        "Implement crypto-shredded PII separation: decouple operational profile data (immediately erasable upon DSAR) from a segregated, access-restricted, tokenized regulatory ledger vault retaining only minimum statutorily required fields with documented legal-hold rationale and zero secondary analytics use.",
      remaining_uncertainty:
        "Whether a supervisory authority accepts pseudonymized/segregated statutory archival for third-country AML obligations under Art. 17(3)(e) requires jurisdiction-specific legal counsel determination.",
      human_review_requirement:
        "Mandatory sign-off from EU data protection counsel and US BSA/FinCEN regulatory counsel required before deployment.",
    });
  }

  // Rule 2: Strict Data Localization vs Cross-Border Transfer / Centralized Storage
  const localizationEv = findByPattern(/\b(stored in a system only in india|only in india|locali[sz]ation)\b/i);
  const transferEv = findByPattern(/\b(transfer.*third country|appropriate safeguards|standard of protection|outside singapore)\b/i, localizationEv?.jurisdiction);
  if (localizationEv && transferEv) {
    const pairKey = [localizationEv.id, transferEv.id].sort().join("::");
    usedPairs.add(pairKey);
    const centralizesOutside = /us-east|central|united states|cross-border|replication/i.test(featureContext);
    conflicts.push({
      title: `Strict In-Country Payment Data Localization (${localizationEv.framework}) vs. Cross-Border Transfer Architecture (${transferEv.framework})`,
      jurisdiction_a: localizationEv.jurisdiction,
      jurisdiction_b: transferEv.jurisdiction,
      framework_a: localizationEv.framework,
      framework_b: transferEv.framework,
      provision_a: localizationEv.section_identifier,
      provision_b: transferEv.section_identifier,
      exact_quotation_a: localizationEv.quoted_text,
      exact_quotation_b: transferEv.quoted_text,
      evidence_id_a: localizationEv.id,
      evidence_id_b: transferEv.id,
      obligation_a: `Ensure entire payment system data is stored in systems located strictly within ${localizationEv.jurisdiction} (${localizationEv.section_identifier}).`,
      obligation_b: `Permit cross-border data transfers only under prescribed adequacy or enforceable safeguard mechanisms (${transferEv.section_identifier}).`,
      conflict_explanation: centralizesOutside
        ? "The product feature proposes continuous streaming replication of Indian payment telemetry to a centralized US-East analytics lake, conflicting with RBI's mandate to store payment system data exclusively in India while also triggering third-country transfer safeguards for EU/SG records."
        : "Regional storage exclusivity requirements interact with multi-region cross-border transfer safeguards when processing unified global payment records.",
      applicability_assumptions:
        "Applies to domestic Indian payment leg data handled by payment system providers and cross-border telemetry replicated outside the origin jurisdiction.",
      exceptions:
        "RBI Para 2(i) allows storing the foreign leg of a cross-border transaction in the foreign country if required; GDPR Art. 46 allows transfers where enforceable safeguards exist.",
      simultaneous_compliance_assessment:
        "Incompatible with a single centralized US-East database; achievable only via regionalized data residency pods and federated non-PII risk-score exchange.",
      conflict_type: centralizesOutside ? "Direct Conflict" : "Conditional Conflict",
      severity: centralizesOutside ? "Critical" : "High",
      evidence_status:
        localizationEv.verification_status === "Verified" && transferEv.verification_status === "Verified"
          ? "Verified"
          : "Partially Supported",
      proposed_technical_workaround:
        "Deploy dedicated India regional database and local fraud scoring pod (ap-south-1) storing full Indian payment payloads exclusively in India; exchange only aggregated, anonymized model weights or foreign-leg settlement tokens via a policy-enforced Cross-Border Access Gateway with SCC/TIA controls for EEA data.",
      remaining_uncertainty:
        "Exact boundary between 'domestic leg' and 'foreign leg' payment telemetry under RBI FAQs and any forthcoming Indian DPDP Section 16 negative country list requires counsel review.",
      human_review_requirement:
        "Indian payment regulatory counsel and EEA transfer impact assessment (TIA) specialist review required.",
    });
  }

  // Rule 3: Multi-Jurisdiction Breach Notification Timelines (Potential Regulatory Tension / Compatible Obligations — NOT falsely elevated to Direct Conflict!)
  const breachEvs = verified.filter((e) => /\b(data breach|72 hours|3 calendar days|intimate the board|supervisory authority)\b/i.test(e.quoted_text));
  if (breachEvs.length >= 2) {
    const b1 = breachEvs[0]!;
    const b2 = breachEvs.find((b) => b.jurisdiction !== b1.jurisdiction);
    if (b2) {
      const pairKey = [b1.id, b2.id].sort().join("::");
      if (!usedPairs.has(pairKey)) {
        usedPairs.add(pairKey);
        conflicts.push({
          title: `Overlapping Breach Notification Deadlines (${b1.framework} vs. ${b2.framework})`,
          jurisdiction_a: b1.jurisdiction,
          jurisdiction_b: b2.jurisdiction,
          framework_a: b1.framework,
          framework_b: b2.framework,
          provision_a: b1.section_identifier,
          provision_b: b2.section_identifier,
          exact_quotation_a: b1.quoted_text,
          exact_quotation_b: b2.quoted_text,
          evidence_id_a: b1.id,
          evidence_id_b: b2.id,
          obligation_a: `Notify competent supervisory authority within statutory window upon awareness (${b1.section_identifier}).`,
          obligation_b: `Notify regulator and/or affected individuals per statutory assessment and intimation rule (${b2.section_identifier}).`,
          conflict_explanation:
            "The two frameworks impose different trigger moments (awareness vs. post-assessment) and recipient scopes (regulator-only vs. regulator plus every affected individual), creating operational coordination tension rather than legal impossibility.",
          applicability_assumptions: "Applies when a single security incident impacts personal data of individuals across both jurisdictions.",
          exceptions: "GDPR Art. 33 exempts breaches unlikely to result in risk to rights and freedoms; Singapore PDPA applies to notifiable breaches meeting scale/harm thresholds.",
          simultaneous_compliance_assessment:
            "Simultaneous compliance IS achievable by harmonizing internal incident response SLA to the strictest common denominator (e.g., triage within 24 hours, parallel filings within 72 hours / 3 calendar days).",
          conflict_type: "Potential Regulatory Tension",
          severity: "Medium",
          evidence_status:
            b1.verification_status === "Verified" && b2.verification_status === "Verified"
              ? "Verified"
              : "Partially Supported",
          proposed_technical_workaround:
            "Build an automated Breach Notification Workflow with a 24-hour triage clock, jurisdiction-tagged impact classification, and parallel regulator/data-subject notification templates.",
          remaining_uncertainty:
            "Prescribed intimation format and exact timeline under subordinate Indian DPDP rules may tighten the operational window once notified.",
          human_review_requirement: "Incident response legal counsel to validate multi-jurisdiction notification playbooks.",
        });
      }
    }
  }

  // Rule 4: Cross-Jurisdiction Erasure & Access Harmonization (Compatible Obligations or Conditional Conflict)
  const accessEvs = verified.filter((e) => /\b(right of access|summary of personal data|access to personal data|rectification|correct inaccurate)\b/i.test(e.quoted_text));
  if (accessEvs.length >= 2) {
    const a1 = accessEvs[0]!;
    const a2 = accessEvs.find((a) => a.jurisdiction !== a1.jurisdiction);
    if (a2) {
      const pairKey = [a1.id, a2.id].sort().join("::");
      if (!usedPairs.has(pairKey)) {
        usedPairs.add(pairKey);
        conflicts.push({
          title: `Cross-Border Data Subject Access & Disclosure Scope (${a1.framework} vs. ${a2.framework})`,
          jurisdiction_a: a1.jurisdiction,
          jurisdiction_b: a2.jurisdiction,
          framework_a: a1.framework,
          framework_b: a2.framework,
          provision_a: a1.section_identifier,
          provision_b: a2.section_identifier,
          exact_quotation_a: a1.quoted_text,
          exact_quotation_b: a2.quoted_text,
          evidence_id_a: a1.id,
          evidence_id_b: a2.id,
          obligation_a: `Provide access, processing purposes, recipients, and storage period disclosures (${a1.section_identifier}).`,
          obligation_b: `Provide statutory summary of personal data, processing activities, and processor identities (${a2.section_identifier}).`,
          conflict_explanation:
            "Both statutes mandate transparent data subject access with slightly varying metadata fields (e.g., explicit list of all processors and fiduciaries under DPDP vs. storage period and recipient categories under GDPR). These obligations differ in detail but do not conflict.",
          applicability_assumptions: "Applies to authenticated self-service privacy portal requests across regions.",
          exceptions: "Statutory exemptions for third-party privacy rights or trade secrets where expressly provided by statute.",
          simultaneous_compliance_assessment:
            "Fully compatible: a unified DSAR schema exporting the union of required metadata fields satisfies both statutes concurrently.",
          conflict_type: "Compatible Obligations",
          severity: "Low",
          evidence_status:
            a1.verification_status === "Verified" && a2.verification_status === "Verified"
              ? "Verified"
              : "Partially Supported",
          proposed_technical_workaround:
            "Expose a unified DSAR & Rectification API returning a superset payload (personal data, processing purposes, retention windows, and live processor/fiduciary registry).",
          remaining_uncertainty: "Identity verification standards for DSAR requests vary by supervisory guidance.",
          human_review_requirement: "Privacy counsel review of DSAR export template fields.",
        });
      }
    }
  }

  // If still empty but we have 2+ jurisdictions in evidence, create a transparent comparative pair
  if (conflicts.length === 0 && verified.length >= 2) {
    const first = verified[0]!;
    const second = verified.find((e) => e.jurisdiction !== first.jurisdiction) ?? verified[1]!;
    conflicts.push({
      title: `Cross-Provision Interaction: ${first.framework} (${first.section_identifier}) & ${second.framework} (${second.section_identifier})`,
      jurisdiction_a: first.jurisdiction,
      jurisdiction_b: second.jurisdiction,
      framework_a: first.framework,
      framework_b: second.framework,
      provision_a: first.section_identifier,
      provision_b: second.section_identifier,
      exact_quotation_a: first.quoted_text,
      exact_quotation_b: second.quoted_text,
      evidence_id_a: first.id,
      evidence_id_b: second.id,
      obligation_a: first.claim,
      obligation_b: second.claim,
      conflict_explanation:
        "Both retrieved statutory provisions apply to the described feature's data lifecycle. Differences in scope require harmonized controls rather than indicating proven legal impossibility.",
      applicability_assumptions: "Subject to factual applicability of both frameworks to the product's data subjects.",
      exceptions: "Evaluate express statutory exemptions contained in each cited provision.",
      simultaneous_compliance_assessment: "Simultaneous compliance appears feasible via modular regional controls.",
      conflict_type: "Potential Regulatory Tension",
      severity: "Medium",
      evidence_status:
        first.verification_status === "Verified" && second.verification_status === "Verified"
          ? "Verified"
          : "Partially Supported",
      proposed_technical_workaround:
        "Apply regional policy routing and strict data minimization so each jurisdiction's strictest verified rule governs its resident records.",
      remaining_uncertainty: "Formal legal applicability opinion required.",
      human_review_requirement: "Qualified legal counsel review required prior to implementation.",
    });
  }

  return conflicts;
}

/**
 * Agent 5: Builds the React Flow technical architecture graph with strict evidence traceability.
 */
export function buildComplianceArchitecture(
  input: NewAnalysisInput,
  evidence: VerifiedEvidenceInput[],
  conflicts: DraftConflict[],
): { nodes: ArchitectureNodeData[]; edges: ArchitectureEdgeData[] } {
  const pickEvidenceIds = (regex: RegExp): string[] => {
    const matched = evidence
      .filter((e) => e.verification_status === "Verified" && regex.test(`${e.section_identifier} ${e.quoted_text} ${e.claim}`))
      .map((e) => e.id);
    return matched.length > 0 ? matched.slice(0, 4) : evidence.filter((e) => e.verification_status === "Verified").slice(0, 1).map((e) => e.id);
  };

  const primaryRegion = input.jurisdictions.join(", ") || "Multi-Region";
  const hasLocalization = conflicts.some((c) => /locali[sz]ation|india/i.test(c.title + c.conflict_explanation));
  const hasRetentionConflict = conflicts.some((c) => /erasure.*retention|retention.*erasure/i.test(c.title + c.conflict_explanation));

  const nodes: ArchitectureNodeData[] = [
    {
      id: "client-app",
      component_name: "Client Application",
      layer: "Edge & Collection",
      purpose: `User-facing interface for ${input.feature.feature_name} including privacy & DSAR portal.`,
      technical_implementation: "TLS 1.3 client SDK with jurisdiction detection, granular consent banners, and authenticated DSAR/erasure request submission.",
      related_obligations: ["Transparent collection notice", "Accessible consent withdrawal", "Self-service DSAR entry"],
      supporting_evidence_ids: pickEvidenceIds(/consent|access|transparent|withdraw/i),
      security_considerations: "Zero unencrypted PII in browser storage; strict CSP and MFA for privacy requests.",
      limitations: "Client-side geolocation can be spoofed; residency classification must be confirmed server-side via KYC.",
      remaining_legal_uncertainty: "Jurisdiction-specific notice language must be approved by local counsel.",
      processing_location: "End-User Device (Global)",
      storage_location: "Ephemeral session memory only",
      security_boundary: "Public Untrusted Zone",
      position: { x: 40, y: 180 },
    },
    {
      id: "api-gateway",
      component_name: "API Gateway",
      layer: "Ingress & Routing",
      purpose: "Jurisdiction-aware ingress enforcement, mTLS termination, and residency-tagged request routing.",
      technical_implementation: "Geo-pinned API Gateway inspecting immutable user residency claims before dispatching payloads to regional pods.",
      related_obligations: ["Lawful processing enforcement", "Prevent unauthorized cross-border leakage"],
      supporting_evidence_ids: pickEvidenceIds(/transfer|security|only in india|lawful/i),
      security_considerations: "WAF, rate limiting, JWT claim validation, and zero payload body logging at edge.",
      limitations: "Cannot inspect opaque third-party webhook payloads without schema enforcement.",
      remaining_legal_uncertainty: "Transient edge routing logs may qualify as personal data in EEA jurisdictions.",
      processing_location: `Regional Edge PoPs (${primaryRegion})`,
      storage_location: "Stateless (metadata metrics only)",
      security_boundary: "DMZ / Perimeter Boundary",
      position: { x: 310, y: 180 },
    },
    {
      id: "consent-mgmt",
      component_name: "Consent Management",
      layer: "Governance & Rights",
      purpose: "Immutable consent receipt ledger and one-click withdrawal propagation engine.",
      technical_implementation: "Event-sourced consent registry publishing real-time revocation events to regional processors and third-party connectors.",
      related_obligations: ["Comparable ease of consent withdrawal", "Purpose limitation validation"],
      supporting_evidence_ids: pickEvidenceIds(/consent|withdraw|purpose/i),
      security_considerations: "Signed consent receipts with tamper-evident hash chain.",
      limitations: "Cannot override statutory legal bases where consent is not the applicable ground.",
      remaining_legal_uncertainty: "Granular consent bundling standards vary across EU Member States and India DPDP rules.",
      processing_location: "Regional Governance Pods",
      storage_location: "Regional Consent Store",
      security_boundary: "Core Compliance Zone",
      position: { x: 310, y: 20 },
    },
    {
      id: "iam-rbac",
      component_name: "Identity & Access Management",
      layer: "Security & Access",
      purpose: "Least-privilege RBAC/ABAC gating personnel and service access by jurisdiction and legal basis.",
      technical_implementation: "Attribute-based access policies tying operator region, role, and ticketed legal-hold approval to short-lived tokens.",
      related_obligations: ["Prevent unauthorized access/disclosure", "Segregation of regulatory archive"],
      supporting_evidence_ids: pickEvidenceIds(/security|unauthorised access|protection|confidentiality/i),
      security_considerations: "Hardware-backed MFA, just-in-time privileged elevation, zero standing admin access.",
      limitations: "Requires organizational governance to audit role assignments quarterly.",
      remaining_legal_uncertainty: "Remote administrative viewing across borders may be deemed a restricted transfer under GDPR Art. 44.",
      processing_location: "Federated Identity Plane",
      storage_location: "Encrypted Directory",
      security_boundary: "Zero-Trust Control Plane",
      position: { x: 310, y: 350 },
    },
    {
      id: "regional-proc",
      component_name: "Regional Processing Services",
      layer: "Compute Pods",
      purpose: `Isolated regional compute pods executing ${input.feature.feature_name} logic locally before any cross-border aggregation.`,
      technical_implementation: hasLocalization
        ? "Dedicated India (ap-south-1), EU (eu-central-1), US (us-east-1), and SG (ap-southeast-1) compute pods performing local fraud scoring and tokenization."
        : "Region-pinned microservice clusters processing resident personal data within designated jurisdictional boundaries.",
      related_obligations: ["Data minimization", "In-country processing for localized payment data", "Accuracy & rectification"],
      supporting_evidence_ids: pickEvidenceIds(/only in india|minim|accurate|processing|rectification/i),
      security_considerations: "Memory-isolated containers, private VPC peering, no cross-region debug dumps.",
      limitations: "Distributed ML model training requires federated learning or synthetic features, increasing ops complexity.",
      remaining_legal_uncertainty: "Whether model gradients derived from personal data remain personal data is legally unsettled.",
      processing_location: hasLocalization ? "EU (eu-central-1), India (ap-south-1), US (us-east-1), SG (ap-southeast-1)" : primaryRegion,
      storage_location: "Ephemeral encrypted scratch volumes",
      security_boundary: "Regional Sovereign Compute VPC",
      position: { x: 590, y: 120 },
    },
    {
      id: "jurisdiction-dbs",
      component_name: "Jurisdiction-Specific Databases",
      layer: "Data Residency",
      purpose: "Physically segregated encrypted databases enforcing residency and separating erasable PII from statutory financial ledgers.",
      technical_implementation: hasRetentionConflict
        ? "Dual-vault design: (1) Regional PII Vault with per-subject crypto-shredding keys for immediate erasure; (2) Segregated Immutable Regulatory Archive retaining only minimal tokenized BSA fields under legal hold."
        : "Region-pinned PostgreSQL clusters with tenant-and-jurisdiction schema isolation and automated residency checks.",
      related_obligations: ["In-country storage exclusivity", "Statutory retention where mandated", "Mandatory erasure of non-exempt PII"],
      supporting_evidence_ids: pickEvidenceIds(/only in india|five years|erasure|stored/i),
      security_considerations: "TDE + column-level envelope encryption with regional HSM keys.",
      limitations: "Cross-region queries require federated aggregation and cannot join raw PII tables.",
      remaining_legal_uncertainty: "Regulatory acceptance of tokenized archival for overlapping EU/US retention mandates requires counsel sign-off.",
      processing_location: "In-Region Database Engines",
      storage_location: hasLocalization ? "Strict In-Country Shards (IN-only for India payments, EU, US, SG)" : primaryRegion,
      security_boundary: "Restricted Data Vault Zone",
      position: { x: 880, y: 60 },
    },
    {
      id: "encryption-kms",
      component_name: "Encryption Service (Regional KMS)",
      layer: "Cryptographic Controls",
      purpose: "Per-jurisdiction HSM key management, pseudonymization, and cryptographic erasure support.",
      technical_implementation: "Regional BYOK/HYOK KMS keys isolated per jurisdiction; per-user DEKs destroyed on verified erasure for non-exempt data.",
      related_obligations: ["State-of-the-art encryption and pseudonymization", "Reasonable security arrangements"],
      supporting_evidence_ids: pickEvidenceIds(/encryption|pseudonymisation|security|protect/i),
      security_considerations: "FIPS 140-3 Level 3 HSMs, automated 90-day key rotation, dual-custody key policies.",
      limitations: "Cryptographic erasure does not substitute for physical record purging where a regulator demands literal deletion.",
      remaining_legal_uncertainty: "Supervisory authorities differ on whether destroyed-key ciphertext constitutes full erasure.",
      processing_location: "Regional HSM Clusters",
      storage_location: "Hardware Security Modules (Non-Exportable)",
      security_boundary: "Cryptographic Trust Boundary",
      position: { x: 880, y: 230 },
    },
    {
      id: "cross-border-gw",
      component_name: "Cross-Border Access Gateway",
      layer: "Transfer Controls",
      purpose: "Policy-enforced egress proxy blocking prohibited exports and enforcing SCC/adequacy/anonymization gates.",
      technical_implementation: "DLP-inspecting egress gateway that blocks raw Indian payment records from leaving India, strips PII before global fraud analytics, and logs transfer safeguard IDs.",
      related_obligations: ["Chapter V transfer safeguards", "RBI India payment localization enforcement", "Comparable protection verification"],
      supporting_evidence_ids: pickEvidenceIds(/transfer|third country|only in india|outside singapore|safeguards/i),
      security_considerations: "Allowlist-only destinations, schema-validated non-PII payloads, cryptographic transfer receipts.",
      limitations: "Cannot prevent unauthorized manual screenshots or out-of-band exports.",
      remaining_legal_uncertainty: "Transfer Impact Assessments (TIAs) must be updated whenever surveillance laws change in destination countries.",
      processing_location: "Regional Egress Enclaves",
      storage_location: "Transfer Decision Audit Log",
      security_boundary: "Jurisdictional Egress Boundary",
      position: { x: 590, y: 290 },
    },
    {
      id: "deletion-retention",
      component_name: "Data Retention & Deletion Workflow",
      layer: "Lifecycle & Mandatory Rights",
      purpose: "Enforces mandatory statutory erasure, rectification, and DSAR fulfillment while isolating documented legal-hold exceptions.",
      technical_implementation: "Orchestrated saga worker executing cascading erasure across operational stores and third-party processors, verifying statutory retention tags before purging or locking fields.",
      related_obligations: ["Mandatory right to erasure", "Processor cascade deletion", "Right to rectification & access", "Statutory retention compliance"],
      supporting_evidence_ids: pickEvidenceIds(/erasure|delete|rectification|five years|withdraw/i),
      security_considerations: "Tamper-evident deletion certificates containing zero personal data.",
      limitations: "Third-party sub-processor deletion depends on API SLAs and contractual compliance.",
      remaining_legal_uncertainty: "Conflicting third-country legal holds require human legal review escalation before final purge.",
      processing_location: "Regional Lifecycle Orchestrators",
      storage_location: "Pseudonymized Certificate Ledger",
      security_boundary: "Mandatory Rights Enforcement Zone",
      position: { x: 1160, y: 80 },
    },
    {
      id: "breach-audit",
      component_name: "Audit Logging & Breach Notification Workflow",
      layer: "Assurance & Incident Response",
      purpose: "Federated immutable audit logging and automated multi-jurisdiction breach deadline engine (72h GDPR / 3-day PDPA / DPDP intimation).",
      technical_implementation: "WORM-locked regional audit logs linked to SIEM anomaly alerts and an automated incident timer tracking jurisdiction-specific regulator & individual notification deadlines.",
      related_obligations: ["72-hour supervisory breach notification", "3-calendar-day PDPC notification", "DPDP Board & Data Principal intimation", "Ongoing resilience & auditability"],
      supporting_evidence_ids: pickEvidenceIds(/breach|72 hours|3 calendar days|intimate|audit|integrity/i),
      security_considerations: "Cryptographically chained WORM logs with scrubbed PII and automated alerting.",
      limitations: "Automated timers assist legal teams but cannot determine legal threshold of 'risk to rights and freedoms' autonomously.",
      remaining_legal_uncertainty: "Exact breach materiality thresholds and subordinate notification templates require legal counsel confirmation.",
      processing_location: "Federated Regional SIEM + Central Metadata Collector",
      storage_location: "Regional WORM Audit Buckets",
      security_boundary: "Immutable Assurance Zone",
      position: { x: 1160, y: 260 },
    },
  ];

  const edges: ArchitectureEdgeData[] = [
    { id: "e1", source: "client-app", target: "api-gateway", label: "TLS 1.3 + Residency Claim", cross_border: false, control_point: "Edge Auth & Geo-Tagging" },
    { id: "e2", source: "api-gateway", target: "consent-mgmt", label: "Verify Active Consent", cross_border: false, control_point: "Consent Gate" },
    { id: "e3", source: "api-gateway", target: "iam-rbac", label: "RBAC/ABAC Token Check", cross_border: false, control_point: "Least-Privilege Enforcement" },
    { id: "e4", source: "api-gateway", target: "regional-proc", label: "Region-Pinned Dispatch", cross_border: false, control_point: "Sovereign Routing" },
    { id: "e5", source: "regional-proc", target: "jurisdiction-dbs", label: "Encrypted In-Region Write", cross_border: false, control_point: "Data Residency Lock" },
    { id: "e6", source: "regional-proc", target: "encryption-kms", label: "Envelope Encrypt / Tokenize", cross_border: false, control_point: "Regional HSM" },
    { id: "e7", source: "regional-proc", target: "cross-border-gw", label: "Anonymized Risk Features Only", cross_border: true, control_point: "DLP + SCC / Localization Filter" },
    { id: "e8", source: "jurisdiction-dbs", target: "deletion-retention", label: "DSAR / Erasure / Hold Saga", cross_border: false, control_point: "Mandatory Rights Engine" },
    { id: "e9", source: "encryption-kms", target: "deletion-retention", label: "Crypto-Shred Non-Exempt Keys", cross_border: false, control_point: "Verifiable Erasure" },
    { id: "e10", source: "cross-border-gw", target: "breach-audit", label: "Transfer & Egress Telemetry", cross_border: true, control_point: "Federated Audit Trail" },
    { id: "e11", source: "deletion-retention", target: "breach-audit", label: "Compliance & SLA Events", cross_border: false, control_point: "72h / 3-Day Breach Clock" },
  ];

  return { nodes, edges };
}

/**
 * Agent 6: Generates the complete 18-section Compliance Engineering Specification.
 * Every legal requirement references verified evidence UUIDs or is explicitly marked unresolved.
 */
export function buildEighteenSectionPolicy(
  input: NewAnalysisInput,
  evidence: VerifiedEvidenceInput[],
  conflicts: DraftConflict[],
  nodes: ArchitectureNodeData[],
): PolicySectionItem[] {
  const matchEv = (regex: RegExp) =>
    evidence.filter((e) => e.verification_status === "Verified" && regex.test(`${e.section_identifier} ${e.quoted_text} ${e.claim}`));

  const makeReq = (
    id: string,
    statement: string,
    matched: VerifiedEvidenceInput[],
    fallbackReason: string,
    mandatoryRight = false,
  ) => {
    if (matched.length === 0) {
      return {
        requirement_id: id,
        statement,
        evidence_ids: [],
        evidence_status: "Insufficient Corpus" as EvidenceStatus,
        unresolved: true,
        unresolved_reason: `${INSUFFICIENT_EVIDENCE_LABEL} ${fallbackReason}`,
        mandatory_right_protected: mandatoryRight,
      };
    }
    return {
      requirement_id: id,
      statement,
      evidence_ids: matched.map((m) => m.id),
      evidence_status: "Verified" as EvidenceStatus,
      unresolved: false,
      mandatory_right_protected: mandatoryRight,
    };
  };

  const verifiedAll = evidence.filter((e) => e.verification_status === "Verified");
  const collectionEv = matchEv(/lawful|transparent|purpose|consent|collected/i);
  const processingEv = matchEv(/processing|minim|accurate|necessary|consent/i);
  const storageEv = matchEv(/stored|only in india|storage|retention|five years/i);
  const transferEv = matchEv(/transfer|third country|safeguards|outside|only in india/i);
  const retentionEv = matchEv(/erasure|delete|five years|no longer than|withdraw/i);
  const securityEv = matchEv(/security|encryption|pseudonymisation|protect|unauthorised/i);
  const breachEv = matchEv(/breach|72 hours|3 calendar days|intimate|supervisory/i);
  const rightsEv = matchEv(/erasure|access|rectification|correction|withdraw|delete/i);

  return [
    {
      number: 1,
      title: "Executive Summary",
      summary: `Compliance engineering specification for ${input.product.name} — ${input.feature.feature_name}. Covers ${input.jurisdictions.length} selected jurisdiction(s), ${verifiedAll.length} verified statutory provision(s), and ${conflicts.length} evaluated cross-jurisdictional interaction(s). Drafted for technical planning only; qualified legal counsel review is mandatory.`,
      requirements: [
        makeReq(
          "POL-01.1",
          "Engineering teams must implement regionalized data residency, mandatory user rights workflows, and verifiable evidence traceability prior to production launch.",
          verifiedAll.slice(0, 3),
          "Upload authoritative statutes for selected jurisdictions to ground baseline governance.",
        ),
      ],
    },
    {
      number: 2,
      title: "Product Feature Description",
      summary: `${input.feature.detailed_description} Business purpose: ${input.product.business_purpose}. Data subjects: ${input.feature.data_subjects.join(", ") || "Not specified"}.`,
      requirements: [
        makeReq(
          "POL-02.1",
          `Scope feature processing strictly to declared categories: ${input.feature.data_processed.join(", ") || "Declared feature scope"}.`,
          processingEv.slice(0, 2),
          "No purpose-limitation statute verified in current corpus.",
        ),
      ],
    },
    {
      number: 3,
      title: "Applicable Jurisdictions",
      summary: `Selected jurisdictions under evaluation: ${input.jurisdictions.join(", ")}. Statutory applicability is determined strictly from retrieved corpus evidence and remains subject to legal counsel confirmation.`,
      requirements: input.jurisdictions.map((jur, idx) => {
        const jurEv = verifiedAll.filter((e) => e.jurisdiction === jur);
        return makeReq(
          `POL-03.${idx + 1}`,
          `Jurisdiction ${jur}: enforce verified statutory controls for resident data subjects and local infrastructure operations.`,
          jurEv.slice(0, 3),
          `No verified statutory documents for ${jur} were found in the configured corpus.`,
        );
      }),
    },
    {
      number: 4,
      title: "Regulatory Framework Inventory",
      summary: `Evaluated frameworks selected from corpus: ${input.selected_frameworks.join(", ") || "None selected"}.`,
      requirements: (input.selected_frameworks.length > 0 ? input.selected_frameworks : ["Unselected Framework"]).map((fw, idx) => {
        const fwEv = verifiedAll.filter((e) => e.framework === fw);
        return makeReq(
          `POL-04.${idx + 1}`,
          `Framework ${fw}: maintain versioned statutory provenance and re-verify controls upon regulatory amendments.`,
          fwEv.slice(0, 3),
          `No indexed provisions matched framework "${fw}".`,
        );
      }),
    },
    {
      number: 5,
      title: "Verified Statutory Obligations",
      summary: `Catalog of ${verifiedAll.length} programmatically verified statutory obligations retrieved verbatim from the configured corpus.`,
      requirements:
        verifiedAll.length > 0
          ? verifiedAll.slice(0, 8).map((ev, idx) => ({
              requirement_id: `POL-05.${idx + 1}`,
              statement: `[${ev.jurisdiction} / ${ev.framework} ${ev.section_identifier}] ${ev.claim}`,
              evidence_ids: [ev.id],
              evidence_status: "Verified" as EvidenceStatus,
              unresolved: false,
            }))
          : [
              makeReq(
                "POL-05.1",
                "Verified statutory obligations cannot be enumerated because no corpus passages passed exact-text verification.",
                [],
                "Upload primary statutory documents into Regulatory Corpus.",
              ),
            ],
    },
    {
      number: 6,
      title: "Mandatory User Rights",
      summary: "MANDATORY RIGHTS PROTECTION: ACTIVE. Non-waivable statutory rights of access, rectification, erasure, and consent withdrawal must be preserved intact and never converted into optional policies.",
      requirements: [
        makeReq(
          "POL-06.1",
          "Preserve non-waivable Right to Erasure / Deletion with processor cascade notification; restrict retention exclusively to verifiable statutory exceptions.",
          matchEv(/erasure|delete|forgotten/i),
          "No statutory erasure provision indexed in corpus.",
          true,
        ),
        makeReq(
          "POL-06.2",
          "Preserve authenticated Right of Access returning complete personal data summary, processing purposes, and processor/recipient disclosures.",
          matchEv(/right of access|summary of personal data|access to personal data/i),
          "No statutory access right provision indexed in corpus.",
          true,
        ),
        makeReq(
          "POL-06.3",
          "Preserve Right to Rectification / Correction propagating accurate updates across primary and downstream data stores.",
          matchEv(/rectification|correction|inaccurate/i),
          "No statutory correction right provision indexed in corpus.",
          true,
        ),
        makeReq(
          "POL-06.4",
          "Preserve Right to Withdraw Consent with comparable ease to consent granting, halting non-exempt processing immediately.",
          matchEv(/withdraw.*consent/i),
          "No statutory consent withdrawal provision indexed in corpus.",
          true,
        ),
      ],
    },
    {
      number: 7,
      title: "Data Collection Policy",
      summary: `Data collected: ${input.feature.data_collected.join(", ") || "Not specified"}. Collection must enforce explicit purpose disclosure and strict data minimization.`,
      requirements: [
        makeReq(
          "POL-07.1",
          "Collect only personal data strictly adequate, relevant, and limited to the declared feature purpose, with verifiable notice and lawful basis.",
          collectionEv.slice(0, 3),
          "No data collection or minimization provision indexed in corpus.",
        ),
      ],
    },
    {
      number: 8,
      title: "Data Processing Policy",
      summary: `Processing locations: ${input.feature.processing_locations.join(", ") || "Not specified"}. Processing operations: ${input.feature.data_processed.join(", ") || "Not specified"}.`,
      requirements: [
        makeReq(
          "POL-08.1",
          "Enforce purpose-bound regional processing pipelines with verifiable legal basis tags attached to every processing job.",
          processingEv.slice(0, 3),
          "No processing governance statute indexed in corpus.",
        ),
      ],
    },
    {
      number: 9,
      title: "Data Storage Requirements",
      summary: `Declared storage locations: ${input.feature.storage_locations.join(", ") || "Not specified"}. Segregated regional storage pods must enforce residency rules.`,
      requirements: [
        makeReq(
          "POL-09.1",
          "Store covered payment system data strictly within in-country storage systems where mandated by applicable localization directives, separating foreign-leg copies only where expressly permitted.",
          storageEv.slice(0, 3),
          "No statutory storage residency provision indexed in corpus.",
        ),
      ],
    },
    {
      number: 10,
      title: "Cross-Border Transfer Controls",
      summary: `Declared cross-border flows: ${input.feature.cross_border_transfers || "None declared"}.`,
      requirements: [
        makeReq(
          "POL-10.1",
          "Gate all cross-border transfers through the Cross-Border Access Gateway enforcing adequacy, enforceable safeguards (e.g., SCCs/TIAs), or blocking exports prohibited by localization rules.",
          transferEv.slice(0, 3),
          "No cross-border transfer statute indexed in corpus.",
        ),
      ],
    },
    {
      number: 11,
      title: "Retention and Deletion Requirements",
      summary: `Declared retention posture: ${input.feature.retention_requirements || "Not specified"}. No statutory retention deadlines are invented outside retrieved corpus evidence.`,
      requirements: [
        makeReq(
          "POL-11.1",
          "Limit personal data storage strictly to the period necessary for declared purposes unless a verified statutory retention obligation applies (e.g., 5-year covered funds transfer records under 31 CFR § 1010.410).",
          retentionEv.slice(0, 4),
          "No statutory retention or erasure deadline verified in corpus.",
          true,
        ),
      ],
    },
    {
      number: 12,
      title: "Security and Access-Control Requirements",
      summary: `Technical security baseline: ${input.feature.technical_requirements || "Encryption, RBAC, and resilience controls"}.`,
      requirements: [
        makeReq(
          "POL-12.1",
          "Implement state-of-the-art encryption, pseudonymization, regional HSM key isolation, and least-privilege RBAC/ABAC to prevent unauthorized access or loss.",
          securityEv.slice(0, 3),
          "No statutory security-of-processing provision indexed in corpus.",
        ),
      ],
    },
    {
      number: 13,
      title: "Breach Notification Requirements",
      summary: "Automated incident triage and statutory notification deadline tracking grounded strictly in verified statutory timelines.",
      requirements: [
        makeReq(
          "POL-13.1",
          "Maintain automated breach escalation enforcing verified notification timelines (e.g., 72 hours under GDPR Art. 33(1), 3 calendar days under Singapore PDPA Sec. 26D(1), and Board/Data Principal intimation under India DPDP Sec. 8(6)).",
          breachEv.slice(0, 4),
          "No statutory breach notification provision indexed in corpus.",
          true,
        ),
      ],
    },
    {
      number: 14,
      title: "Audit and Monitoring Requirements",
      summary: "Federated immutable audit logging verifying regional residency, DSAR completion, consent state, and cross-border egress decisions.",
      requirements: [
        makeReq(
          "POL-14.1",
          "Retain tamper-evident, PII-minimized regional audit trails supporting supervisory authority inquiries and ongoing system resilience verification.",
          securityEv.concat(breachEv).slice(0, 3),
          "No audit or resilience statutory provision indexed in corpus.",
        ),
      ],
    },
    {
      number: 15,
      title: "Technical Implementation Controls",
      summary: `Maps all ${nodes.length} engineered architecture components directly to their supporting verified statutory evidence IDs.`,
      requirements: nodes.slice(0, 6).map((node, idx) => ({
        requirement_id: `POL-15.${idx + 1}`,
        statement: `${node.component_name}: ${node.technical_implementation}`,
        evidence_ids: node.supporting_evidence_ids,
        evidence_status: (node.supporting_evidence_ids.length > 0 ? "Verified" : "Insufficient Corpus") as EvidenceStatus,
        unresolved: node.supporting_evidence_ids.length === 0,
        ...(node.supporting_evidence_ids.length === 0 ? { unresolved_reason: INSUFFICIENT_EVIDENCE_LABEL } : {}),
      })),
    },
    {
      number: 16,
      title: "Unresolved Legal Questions",
      summary: "Explicit register of legal ambiguities, cross-jurisdictional conflicts, and corpus gaps requiring qualified legal counsel determination before implementation.",
      requirements:
        conflicts.length > 0
          ? conflicts.map((c, idx) => ({
              requirement_id: `POL-16.${idx + 1}`,
              statement: `[${c.conflict_type} / ${c.severity}] ${c.title}: ${c.remaining_uncertainty} (${c.human_review_requirement})`,
              evidence_ids: [c.evidence_id_a, c.evidence_id_b].filter((x): x is string => Boolean(x)),
              evidence_status: c.evidence_status,
              unresolved: true,
              unresolved_reason: c.remaining_uncertainty,
            }))
          : [
              {
                requirement_id: "POL-16.1",
                statement: "Formal applicability confirmation by qualified legal counsel remains required across all selected jurisdictions.",
                evidence_ids: [],
                evidence_status: "Insufficient Corpus" as EvidenceStatus,
                unresolved: true,
                unresolved_reason: "Automated analysis cannot replace legal counsel sign-off.",
              },
            ],
    },
    {
      number: 17,
      title: "Compliance Testing Checklist",
      summary: "Pre-release engineering verification gates testing residency locks, mandatory rights workflows, and breach timers.",
      requirements: [
        makeReq(
          "POL-17.1",
          "Verify Cross-Border Access Gateway blocks raw localized payloads and logs safeguard metadata for permitted cross-border transfers.",
          transferEv.slice(0, 2),
          "Upload cross-border transfer rules to verify test assertions.",
        ),
        makeReq(
          "POL-17.2",
          "Execute end-to-end DSAR access, rectification, consent withdrawal, and erasure tests confirming processor cascade and legal-hold isolation.",
          rightsEv.slice(0, 3),
          "Upload statutory user rights provisions to ground test cases.",
          true,
        ),
      ],
    },
    {
      number: 18,
      title: "Evidence and Citation Register",
      summary: `Complete provenance register of all ${evidence.length} evidence records evaluated during this analysis (${verifiedAll.length} verified verbatim).`,
      requirements:
        evidence.length > 0
          ? evidence.map((ev, idx) => ({
              requirement_id: `EVID-${String(idx + 1).padStart(2, "0")}`,
              statement: `[${ev.verification_status}] ${ev.document_title} — ${ev.section_identifier} (${ev.jurisdiction} / ${ev.framework})`,
              evidence_ids: [ev.id],
              evidence_status: ev.verification_status,
              unresolved: ev.verification_status !== "Verified",
              ...(ev.verification_status !== "Verified" ? { unresolved_reason: INSUFFICIENT_EVIDENCE_LABEL } : {}),
            }))
          : [
              makeReq(
                "EVID-01",
                "No statutory citations were retrieved from the configured legal corpus.",
                [],
                "Index regulatory documents to populate the Evidence and Citation Register.",
              ),
            ],
    },
  ];
}

export function scorePassagesForProduct(
  input: NewAnalysisInput,
  passages: CorpusPassageSource[],
): CorpusPassageSource[] {
  const haystack = [
    input.product.description,
    input.product.industry,
    input.feature.detailed_description,
    ...input.feature.data_collected,
    ...input.feature.data_processed,
    ...input.feature.data_stored,
    input.feature.cross_border_transfers,
    input.feature.retention_requirements,
    input.feature.technical_requirements,
  ]
    .join(" ")
    .toLowerCase();

  const keywords = [
    "erasure", "delete", "retention", "five years", "transfer", "india", "local",
    "breach", "72 hours", "3 calendar days", "access", "rectification", "correction",
    "consent", "withdraw", "encryption", "security", "payment", "personal data", "lawful",
  ];

  return [...passages]
    .map((p) => {
      const lower = `${p.section_identifier} ${p.exact_text}`.toLowerCase();
      let score = 1;
      if (input.jurisdictions.includes(p.jurisdiction)) score += 6;
      if (input.selected_frameworks.includes(p.framework)) score += 6;
      for (const kw of keywords) {
        if (lower.includes(kw) && haystack.includes(kw.split(" ")[0] ?? kw)) {
          score += 2;
        } else if (lower.includes(kw)) {
          score += 1;
        }
      }
      return { passage: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 24)
    .map((x) => x.passage);
}