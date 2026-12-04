import { GatewayError, streamChatCompletion } from "@lovable.dev/ai-gateway";
import type {
  AgentStatus,
  ArchitectureEdgeData,
  ArchitectureNodeData,
  ExecutionMode,
  NewAnalysisInput,
  PolicySectionItem,
} from "./types";
import { SIMULATED_AI_LABEL } from "./types";
import {
  verifyCitationAgainstCorpus,
  type CorpusPassageSource,
  type VerificationResult,
} from "./citation-verifier";
import {
  buildComplianceArchitecture,
  buildEighteenSectionPolicy,
  detectStatutoryConflicts,
  scorePassagesForProduct,
  type DraftConflict,
  type VerifiedEvidenceInput,
} from "./agent-builders";
import {
  auditMandatoryRightsProtection,
  detectMandatoryRightsFromCorpus,
} from "./mandatory-rights";

export const LEXFORGE_GEMINI_MODEL = "google/gemini-3.8-flash" as const;

export interface AgentStepLog {
  agent_number: number;
  agent_name: string;
  status: AgentStatus;
  started_at: string;
  completed_at: string;
  input_payload: Record<string, unknown>;
  output_payload: Record<string, unknown>;
  evidence_references: string[];
  errors: string[];
  verification_status: string;
}

export interface PipelineExecutionOutput {
  execution_mode: ExecutionMode;
  model_used: string | null;
  ai_notice: string | null;
  product_model: Record<string, unknown>;
  jurisdictional_comparison: Record<string, unknown>;
  verified_evidence: Array<VerificationResult & { temp_id: string }>;
  conflicts: DraftConflict[];
  architecture: {
    nodes: ArchitectureNodeData[];
    edges: ArchitectureEdgeData[];
    mandatory_rights_preserved: boolean;
  };
  policy: {
    sections: PolicySectionItem[];
    unresolved_count: number;
    mandatory_rights_check: Record<string, unknown>;
  };
  agent_logs: AgentStepLog[];
  readiness_score: number;
  risk_level: string;
}

/**
 * Calls Google Gemini via Lovable AI Gateway using streaming by default, returning parsed JSON.
 * Never fakes AI output: returns explicit error details on failure so caller switches transparently.
 */
async function callGeminiJson(
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; error: string }> {
  const hasKey = Boolean(process.env["LOVABLE_API_KEY"]);
  if (!hasKey) {
    return { ok: false, error: SIMULATED_AI_LABEL };
  }
  try {
    const stream = await streamChatCompletion({
      model: LEXFORGE_GEMINI_MODEL,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `${systemPrompt}\nReturn valid JSON only.` },
        { role: "user", content: userPrompt },
      ],
    });

    let fullText = "";
    for await (const event of stream) {
      const delta = event.choices?.[0]?.delta?.content;
      if (typeof delta === "string") {
        fullText += delta;
      }
    }

    const cleaned = fullText
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "");
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    return { ok: true, data: parsed };
  } catch (err) {
    if (err instanceof GatewayError) {
      return {
        ok: false,
        error: `AI Gateway (${err.code}, HTTP ${err.httpStatus ?? "N/A"}): ${err.message}`,
      };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to parse Gemini JSON output.",
    };
  }
}

/**
 * Executes the 7-stage Regulatory Analysis Pipeline (Agents 1 through 7).
 * Agent 8 (Regulatory Change Monitor) runs in the Amendment Simulator workflow.
 */
export async function executeMultiAgentAnalysis(params: {
  input: NewAnalysisInput;
  corpusPassages: CorpusPassageSource[];
  requestedMode: ExecutionMode;
}): Promise<PipelineExecutionOutput> {
  const { input, corpusPassages, requestedMode } = params;
  const agentLogs: AgentStepLog[] = [];
  let effectiveMode: ExecutionMode =
    requestedMode === "live_ai" && Boolean(process.env["LOVABLE_API_KEY"])
      ? "live_ai"
      : "simulated_deterministic";
  let aiNotice: string | null = effectiveMode === "simulated_deterministic" ? SIMULATED_AI_LABEL : null;

  // =========================================================================
  // AGENT 1 — PRODUCT INTELLIGENCE AGENT
  // =========================================================================
  const a1Start = new Date().toISOString();
  let productModel: Record<string, unknown> = {
    product_name: input.product.name,
    feature_name: input.feature.feature_name,
    industry: input.product.industry,
    data_processing_activities: input.feature.data_processed,
    stakeholders: [...input.feature.user_categories, ...input.feature.data_subjects],
    data_flows: [
      {
        source: input.feature.data_subjects.join(", ") || "Users",
        destinations: input.feature.storage_locations,
        processing_regions: input.feature.processing_locations,
        cross_border: Boolean(input.feature.cross_border_transfers.trim()),
      },
    ],
    jurisdictions: input.jurisdictions,
    third_party_access: input.feature.third_party_integrations,
    regulatory_exposure: [
      input.feature.cross_border_transfers ? "Cross-border data transfer exposure" : "Domestic processing exposure",
      input.feature.retention_requirements ? "Retention vs. erasure lifecycle exposure" : "Standard lifecycle governance",
      input.feature.third_party_integrations.length > 0 ? "Third-party processor accountability" : "First-party processing",
    ],
  };
  const a1Errors: string[] = [];

  if (effectiveMode === "live_ai") {
    const aiRes = await callGeminiJson(
      "You are LexForge Agent 1 (Product Intelligence Agent). Extract a concise structured JSON product specification and data-flow model without inventing facts not supplied by the user.",
      JSON.stringify({
        task: "Analyze product & feature into JSON keys: data_processing_activities (string[]), stakeholders (string[]), regulatory_exposure (string[]), risk_surfaces (string[]).",
        product: input.product,
        feature: input.feature,
        jurisdictions: input.jurisdictions,
      }),
    );
    if (aiRes.ok) {
      productModel = { ...productModel, ...aiRes.data, engine: LEXFORGE_GEMINI_MODEL };
    } else {
      a1Errors.push(aiRes.error);
      effectiveMode = "simulated_deterministic";
      aiNotice = `${SIMULATED_AI_LABEL} (${aiRes.error})`;
    }
  }
  agentLogs.push({
    agent_number: 1,
    agent_name: "Product Intelligence Agent",
    status: "Completed",
    started_at: a1Start,
    completed_at: new Date().toISOString(),
    input_payload: {
      product_name: input.product.name,
      feature_name: input.feature.feature_name,
      jurisdictions: input.jurisdictions,
    },
    output_payload: productModel,
    evidence_references: [],
    errors: a1Errors,
    verification_status: "Verified",
  });

  // =========================================================================
  // AGENT 2 — REGULATORY RESEARCH AGENT (Strictly Corpus-Grounded)
  // =========================================================================
  const a2Start = new Date().toISOString();
  const relevantPassages = scorePassagesForProduct(input, corpusPassages);
  const candidateCitations = relevantPassages.map((p) => {
    const firstSentence = p.exact_text.split(/(?<=[.!?])\s+/)[0] ?? p.exact_text.slice(0, 180);
    return {
      document_id: p.document_id,
      section_id: p.section_id,
      section_identifier: p.section_identifier,
      quoted_text: p.exact_text,
      claim: `${p.framework} ${p.section_identifier} governs: ${firstSentence.slice(0, 220)}`,
      interpretation:
        effectiveMode === "live_ai"
          ? `Retrieved from indexed corpus document "${p.document_title}" (${p.jurisdiction}) for cross-jurisdictional evaluation.`
          : `${SIMULATED_AI_LABEL} Retrieved deterministically from indexed corpus passage ${p.section_identifier}.`,
    };
  });

  agentLogs.push({
    agent_number: 2,
    agent_name: "Regulatory Research Agent",
    status: "Completed",
    started_at: a2Start,
    completed_at: new Date().toISOString(),
    input_payload: {
      corpus_pool_size: corpusPassages.length,
      jurisdictions: input.jurisdictions,
      selected_frameworks: input.selected_frameworks,
    },
    output_payload: {
      retrieved_passages: relevantPassages.length,
      provisions: relevantPassages.map((p) => `${p.jurisdiction}: ${p.framework} ${p.section_identifier}`),
    },
    evidence_references: [],
    errors: relevantPassages.length === 0 ? ["No matching statutory passages found in configured corpus."] : [],
    verification_status: relevantPassages.length > 0 ? "Verified" : "Partial",
  });

  // =========================================================================
  // AGENT 7 (Pass 1) — PROGRAMMATIC EVIDENCE VERIFICATION ENGINE
  // Runs before downstream legal synthesis so Agents 3–6 only consume verified evidence!
  // =========================================================================
  const a7Start = new Date().toISOString();
  const verifiedList: Array<VerificationResult & { temp_id: string }> = candidateCitations.map((c) => ({
    ...verifyCitationAgainstCorpus(c, corpusPassages),
    temp_id: crypto.randomUUID(),
  }));

  const verifiedCount = verifiedList.filter((v) => v.verification_status === "Verified").length;
  const evidenceForAgents: VerifiedEvidenceInput[] = verifiedList.map((v) => ({
    id: v.temp_id,
    document_id: v.document_id,
    section_id: v.section_id,
    document_title: v.document_title,
    jurisdiction: v.jurisdiction,
    framework: v.framework,
    section_identifier: v.section_identifier,
    quoted_text: v.quoted_text,
    claim: v.claim,
    verification_status: v.verification_status,
  }));

  // =========================================================================
  // AGENT 3 — JURISDICTIONAL ANALYSIS AGENT
  // =========================================================================
  const a3Start = new Date().toISOString();
  const byJurisdiction: Record<string, { frameworks: string[]; provision_count: number; applicability_status: string }> = {};
  for (const jur of input.jurisdictions) {
    const matched = evidenceForAgents.filter((e) => e.jurisdiction === jur && e.verification_status === "Verified");
    byJurisdiction[jur] = {
      frameworks: Array.from(new Set(matched.map((m) => m.framework))),
      provision_count: matched.length,
      applicability_status:
        matched.length > 0
          ? "Evidence-supported applicability (pending legal counsel confirmation)"
          : "Uncertain jurisdictional scope — no corpus statutes indexed for this jurisdiction",
    };
  }

  let jurisdictionalComparison: Record<string, unknown> = {
    jurisdictions_evaluated: byJurisdiction,
    overlapping_domains: ["Data Subject Rights", "Cross-Border Transfers", "Retention vs. Erasure", "Breach Notification"],
    uncertain_scope_flags: input.jurisdictions
      .filter((j) => (byJurisdiction[j]?.provision_count ?? 0) === 0)
      .map((j) => `Missing statutory corpus coverage for ${j}`),
  };
  const a3Errors: string[] = [];

  if (effectiveMode === "live_ai" && evidenceForAgents.length > 0) {
    const aiRes = await callGeminiJson(
      "You are LexForge Agent 3 (Jurisdictional Analysis Agent). Compare ONLY the verified statutory provisions supplied below. Never invent new citations or deadlines. Distinguish ordinary regulatory differences from potential tensions.",
      JSON.stringify({
        task: "Return JSON with keys: executive_comparison (string), overlapping_obligations (string[]), ordinary_differences (string[]), uncertain_jurisdictional_scope (string[]).",
        product_feature: input.feature.feature_name,
        verified_provisions: evidenceForAgents.slice(0, 12).map((e) => ({
          id: e.id,
          jurisdiction: e.jurisdiction,
          framework: e.framework,
          section: e.section_identifier,
          text: e.quoted_text.slice(0, 350),
        })),
      }),
    );
    if (aiRes.ok) {
      jurisdictionalComparison = { ...jurisdictionalComparison, ...aiRes.data };
    } else {
      a3Errors.push(aiRes.error);
    }
  }

  agentLogs.push({
    agent_number: 3,
    agent_name: "Jurisdictional Analysis Agent",
    status: "Completed",
    started_at: a3Start,
    completed_at: new Date().toISOString(),
    input_payload: { jurisdictions: input.jurisdictions, verified_provisions: verifiedCount },
    output_payload: jurisdictionalComparison,
    evidence_references: evidenceForAgents.filter((e) => e.verification_status === "Verified").map((e) => e.id),
    errors: a3Errors,
    verification_status: verifiedCount > 0 ? "Verified" : "Unverified",
  });

  // =========================================================================
  // AGENT 4 — LEGAL CONFLICT DETECTION AGENT
  // =========================================================================
  const a4Start = new Date().toISOString();
  const conflicts = detectStatutoryConflicts(input, evidenceForAgents);
  const a4Errors: string[] = [];

  if (effectiveMode === "live_ai" && conflicts.length > 0 && verifiedCount > 0) {
    const aiRes = await callGeminiJson(
      "You are LexForge Agent 4 (Legal Conflict Detection Agent). Refine the conflict explanations and legal nuance strictly using the verified provisions provided. Never fabricate citations, never downgrade direct conflicts, and never label compatible obligations as direct conflicts.",
      JSON.stringify({
        task: "Return JSON with key `refinements`: array of objects `{ index: number, conflict_explanation: string, remaining_uncertainty: string }`.",
        conflicts: conflicts.map((c, idx) => ({
          index: idx,
          title: c.title,
          type: c.conflict_type,
          provision_a: `${c.framework_a} ${c.provision_a}: ${c.exact_quotation_a.slice(0, 260)}`,
          provision_b: `${c.framework_b} ${c.provision_b}: ${c.exact_quotation_b.slice(0, 260)}`,
        })),
      }),
    );
    if (aiRes.ok && Array.isArray(aiRes.data["refinements"])) {
      for (const item of aiRes.data["refinements"] as Array<Record<string, unknown>>) {
        const idx = typeof item["index"] === "number" ? item["index"] : -1;
        const target = conflicts[idx];
        if (target) {
          if (typeof item["conflict_explanation"] === "string" && item["conflict_explanation"].length > 20) {
            target.conflict_explanation = item["conflict_explanation"];
          }
          if (typeof item["remaining_uncertainty"] === "string" && item["remaining_uncertainty"].length > 15) {
            target.remaining_uncertainty = item["remaining_uncertainty"];
          }
        }
      }
    } else if (!aiRes.ok) {
      a4Errors.push(aiRes.error);
    }
  }

  agentLogs.push({
    agent_number: 4,
    agent_name: "Legal Conflict Detection Agent",
    status: "Completed",
    started_at: a4Start,
    completed_at: new Date().toISOString(),
    input_payload: { provisions_compared: verifiedCount },
    output_payload: {
      conflicts_detected: conflicts.length,
      breakdown: conflicts.map((c) => ({ title: c.title, type: c.conflict_type, severity: c.severity })),
    },
    evidence_references: conflicts
      .flatMap((c) => [c.evidence_id_a, c.evidence_id_b])
      .filter((x): x is string => Boolean(x)),
    errors: a4Errors,
    verification_status: conflicts.every((c) => c.evidence_status === "Verified") ? "Verified" : "Partial",
  });

  // =========================================================================
  // AGENT 5 — COMPLIANCE ARCHITECT AGENT
  // =========================================================================
  const a5Start = new Date().toISOString();
  const arch = buildComplianceArchitecture(input, evidenceForAgents, conflicts);
  agentLogs.push({
    agent_number: 5,
    agent_name: "Compliance Architect Agent",
    status: "Completed",
    started_at: a5Start,
    completed_at: new Date().toISOString(),
    input_payload: { conflict_count: conflicts.length, jurisdictions: input.jurisdictions },
    output_payload: {
      component_count: arch.nodes.length,
      data_flow_edges: arch.edges.length,
      components: arch.nodes.map((n) => n.component_name),
    },
    evidence_references: Array.from(new Set(arch.nodes.flatMap((n) => n.supporting_evidence_ids))),
    errors: [],
    verification_status: verifiedCount > 0 ? "Verified" : "Partial",
  });

  // =========================================================================
  // AGENT 6 — POLICY GENERATION AGENT
  // =========================================================================
  const a6Start = new Date().toISOString();
  const policySections = buildEighteenSectionPolicy(input, evidenceForAgents, conflicts, arch.nodes);
  const detectedRights = detectMandatoryRightsFromCorpus(
    relevantPassages.map((p) => ({
      section_id: p.section_id,
      document_id: p.document_id,
      jurisdiction: p.jurisdiction,
      framework: p.framework,
      section_identifier: p.section_identifier,
      exact_text: p.exact_text,
    })),
  );
  const rightsAudit = auditMandatoryRightsProtection(arch.nodes, policySections, detectedRights);
  const unresolvedCount = policySections.reduce(
    (acc, sec) => acc + sec.requirements.filter((r) => r.unresolved).length,
    0,
  );

  agentLogs.push({
    agent_number: 6,
    agent_name: "Policy Generation Agent",
    status: "Completed",
    started_at: a6Start,
    completed_at: new Date().toISOString(),
    input_payload: { required_sections: 18, verified_evidence_count: verifiedCount },
    output_payload: {
      generated_sections: policySections.length,
      unresolved_requirements: unresolvedCount,
      mandatory_rights_safeguard_passed: rightsAudit.passed,
    },
    evidence_references: Array.from(
      new Set(policySections.flatMap((s) => s.requirements.flatMap((r) => r.evidence_ids))),
    ),
    errors: rightsAudit.violations,
    verification_status: rightsAudit.passed && verifiedCount > 0 ? "Verified" : "Partial",
  });

  // =========================================================================
  // AGENT 7 — EVIDENCE VERIFICATION AGENT (Final Audit Log Entry)
  // =========================================================================
  const mismatchCount = verifiedList.filter((v) => v.verification_status === "Citation Mismatch").length;
  const unsupportedCount = verifiedList.filter(
    (v) => v.verification_status === "Unsupported" || v.verification_status === "Insufficient Corpus",
  ).length;

  agentLogs.push({
    agent_number: 7,
    agent_name: "Evidence Verification Agent",
    status: "Completed",
    started_at: a7Start,
    completed_at: new Date().toISOString(),
    input_payload: { candidate_citations: candidateCitations.length, corpus_passages: corpusPassages.length },
    output_payload: {
      verified_exact_matches: verifiedCount,
      citation_mismatches: mismatchCount,
      unsupported_or_insufficient: unsupportedCount,
      mandatory_rights_protection: "ACTIVE",
    },
    evidence_references: verifiedList.filter((v) => v.verification_status === "Verified").map((v) => v.temp_id),
    errors:
      mismatchCount > 0 || unsupportedCount > 0
        ? [`Flagged ${mismatchCount} citation mismatch(es) and ${unsupportedCount} unsupported/insufficient item(s).`]
        : [],
    verification_status: verifiedCount > 0 && mismatchCount === 0 ? "Verified" : "Partial",
  });

  // =========================================================================
  // AGENT 8 — REGULATORY CHANGE MONITOR (Idle on initial run; active on amendments)
  // =========================================================================
  const a8Time = new Date().toISOString();
  agentLogs.push({
    agent_number: 8,
    agent_name: "Regulatory Change Monitor",
    status: "Skipped",
    started_at: a8Time,
    completed_at: a8Time,
    input_payload: { trigger: "Initial product analysis baseline" },
    output_payload: {
      message: "Baseline registered for change monitoring. Triggers automatically when a simulated amendment impacts linked corpus sections.",
    },
    evidence_references: [],
    errors: [],
    verification_status: "Verified",
  });

  // Compute readiness score & risk level deterministically from real findings
  const criticalCount = conflicts.filter((c) => c.severity === "Critical").length;
  const highCount = conflicts.filter((c) => c.severity === "High").length;
  const mediumCount = conflicts.filter((c) => c.severity === "Medium").length;

  let readiness = verifiedCount === 0 ? 15 : 88;
  readiness -= criticalCount * 18;
  readiness -= highCount * 10;
  readiness -= mediumCount * 5;
  readiness -= Math.min(20, unresolvedCount * 2);
  readiness = Math.max(10, Math.min(96, readiness));

  const riskLevel =
    verifiedCount === 0
      ? "Insufficient Evidence"
      : criticalCount > 0
        ? "Critical"
        : highCount > 0
          ? "High"
          : mediumCount > 0
            ? "Medium"
            : "Low";

  return {
    execution_mode: effectiveMode,
    model_used: effectiveMode === "live_ai" ? LEXFORGE_GEMINI_MODEL : null,
    ai_notice: aiNotice,
    product_model: productModel,
    jurisdictional_comparison: jurisdictionalComparison,
    verified_evidence: verifiedList,
    conflicts,
    architecture: {
      nodes: arch.nodes,
      edges: arch.edges,
      mandatory_rights_preserved: rightsAudit.passed,
    },
    policy: {
      sections: policySections,
      unresolved_count: unresolvedCount,
      mandatory_rights_check: rightsAudit as unknown as Record<string, unknown>,
    },
    agent_logs: agentLogs,
    readiness_score: readiness,
    risk_level: riskLevel,
  };
}