export type EvidenceStatus =
  | "Verified"
  | "Partially Supported"
  | "Unsupported"
  | "Citation Mismatch"
  | "Insufficient Corpus";

export type ConflictType =
  | "Direct Conflict"
  | "Conditional Conflict"
  | "Potential Regulatory Tension"
  | "Apparent Conflict"
  | "Compatible Obligations"
  | "No Established Conflict"
  | "Insufficient Evidence";

export type ConflictSeverity =
  | "Critical"
  | "High"
  | "Medium"
  | "Low"
  | "No Established Conflict";

export type AgentStatus = "Pending" | "Running" | "Completed" | "Failed" | "Skipped";

export type ExecutionMode = "live_ai" | "simulated_deterministic";

export interface CorpusSectionRecord {
  id: string;
  document_id: string;
  section_identifier: string;
  heading: string;
  exact_text: string;
  normalized_text: string;
  page_number: number | null;
  char_start: number;
  char_end: number;
}

export interface CorpusDocumentRecord {
  id: string;
  title: string;
  jurisdiction: string;
  framework: string;
  source: string;
  version: string;
  effective_date: string | null;
  publication_date: string | null;
  file_format: string;
  storage_path: string | null;
  raw_text: string;
  processing_status: string;
  processing_error: string | null;
  is_demo: boolean;
  is_simulated_amendment: boolean;
  parent_document_id: string | null;
  section_count: number;
  created_at: string;
}

export interface NewAnalysisInput {
  product: {
    name: string;
    description: string;
    industry: string;
    business_purpose: string;
    category: string;
  };
  feature: {
    feature_name: string;
    detailed_description: string;
    data_collected: string[];
    data_processed: string[];
    data_stored: string[];
    data_sharing: string;
    storage_locations: string[];
    processing_locations: string[];
    cross_border_transfers: string;
    third_party_integrations: string[];
    user_categories: string[];
    data_subjects: string[];
    business_operations: string;
    retention_requirements: string;
    technical_requirements: string;
  };
  jurisdictions: string[];
  selected_frameworks: string[];
  is_demo?: boolean;
}

export interface EvidenceRecord {
  id: string;
  analysis_id: string;
  document_id: string | null;
  section_id: string | null;
  document_title: string;
  jurisdiction: string;
  framework: string;
  section_identifier: string;
  page_number: number | null;
  document_version: string;
  quoted_text: string;
  claim: string;
  interpretation: string;
  verification_status: EvidenceStatus;
  verification_notes: string;
  exact_match: boolean;
  created_at: string;
}

export interface ConflictRecord {
  id: string;
  conflict_code: string;
  analysis_id: string;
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
  resolution_status: string;
  created_at: string;
}

export interface ArchitectureNodeData {
  id: string;
  component_name: string;
  layer: string;
  purpose: string;
  technical_implementation: string;
  related_obligations: string[];
  supporting_evidence_ids: string[];
  security_considerations: string;
  limitations: string;
  remaining_legal_uncertainty: string;
  processing_location: string;
  storage_location: string;
  security_boundary: string;
  position: { x: number; y: number };
}

export interface ArchitectureEdgeData {
  id: string;
  source: string;
  target: string;
  label: string;
  cross_border: boolean;
  control_point: string;
}

export interface PolicyRequirementItem {
  requirement_id: string;
  statement: string;
  evidence_ids: string[];
  evidence_status: EvidenceStatus;
  unresolved: boolean;
  unresolved_reason?: string;
  mandatory_right_protected?: boolean;
}

export interface PolicySectionItem {
  number: number;
  title: string;
  summary: string;
  requirements: PolicyRequirementItem[];
}

export interface AgentExecutionRecord {
  id: string;
  analysis_id: string;
  agent_number: number;
  agent_name: string;
  status: AgentStatus;
  started_at: string | null;
  completed_at: string | null;
  input_payload: Record<string, unknown>;
  output_payload: Record<string, unknown>;
  evidence_references: string[];
  errors: string[];
  verification_status: string;
}

export interface MandatoryRightRecord {
  id: string;
  right_code: string;
  jurisdiction: string;
  framework: string;
  right_name: string;
  category: string;
  statutory_provision: string;
  exact_statutory_evidence: string;
  document_id: string | null;
  section_id: string | null;
  evidence_status: string;
  non_waivable: boolean;
  safeguard_rule: string;
  is_demo: boolean;
  created_at: string;
}

export interface DashboardMetrics {
  total_analyses: number;
  uploaded_documents: number;
  active_frameworks: number;
  detected_conflicts: number;
  critical_unresolved_conflicts: number;
  verified_provisions: number;
  pending_compliance_requirements: number;
  simulated_amendments: number;
  overall_compliance_readiness: number;
  has_demo_data: boolean;
  has_authentic_documents: boolean;
}

export const LEXFORGE_DISCLAIMER = `LEXFORGE DISCLAIMER

LexForge provides AI-assisted regulatory research and compliance-engineering drafts for informational and technical planning purposes only. Its outputs are not formal legal advice, legal opinions, or a substitute for qualified legal counsel.

Regulatory applicability, interpretation, jurisdictional conflicts, and proposed technical controls must be reviewed by qualified legal professionals before implementation.

All legal claims must be supported by verifiable statutory evidence from the configured regulatory corpus. Where sufficient evidence is unavailable, the system must explicitly identify the limitation.

LexForge does not authorize the removal, weakening, or circumvention of mandatory statutory rights or legal obligations.`;

export const INSUFFICIENT_EVIDENCE_LABEL =
  "INSUFFICIENT STATUTORY EVIDENCE — CLAIM NOT VERIFIED.";

export const SIMULATED_AI_LABEL =
  "SIMULATED ANALYSIS — AI PROVIDER NOT CONFIGURED.";

export const SIMULATED_AMENDMENT_WARNING =
  "SIMULATED REGULATORY AMENDMENT — NOT AN OFFICIAL LEGAL UPDATE.";

export const MANDATORY_RIGHTS_STATUS_LABEL =
  "MANDATORY RIGHTS PROTECTION: ACTIVE";