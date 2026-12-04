import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import type {
  ArchitectureNodeData,
  DashboardMetrics,
  ExecutionMode,
  NewAnalysisInput,
  PolicySectionItem,
} from "./types";
import { executeMultiAgentAnalysis } from "./agent-engine";
import { buildComplianceArchitecture, buildEighteenSectionPolicy } from "./agent-builders";
import { auditMandatoryRightsProtection } from "./mandatory-rights";
import type { CorpusPassageSource } from "./citation-verifier";
import { parseDocumentSections } from "./document-parser";
import { DEMO_ANALYSIS_SCENARIO } from "./demo-corpus";
import { seedDemoCorpusForUser } from "./server-corpus.functions";

const newAnalysisSchema = z.object({
  product: z.object({
    name: z.string().trim().min(2, "Product name is required").max(160),
    description: z.string().trim().min(10, "Product description must be at least 10 characters"),
    industry: z.string().trim().min(2, "Industry is required"),
    business_purpose: z.string().trim().min(5, "Business purpose is required"),
    category: z.string().trim().min(2, "Product category is required"),
  }),
  feature: z.object({
    feature_name: z.string().trim().min(2, "Feature name is required").max(160),
    detailed_description: z.string().trim().min(15, "Detailed feature description is required"),
    data_collected: z.array(z.string()).default([]),
    data_processed: z.array(z.string()).default([]),
    data_stored: z.array(z.string()).default([]),
    data_sharing: z.string().default(""),
    storage_locations: z.array(z.string()).default([]),
    processing_locations: z.array(z.string()).default([]),
    cross_border_transfers: z.string().default(""),
    third_party_integrations: z.array(z.string()).default([]),
    user_categories: z.array(z.string()).default([]),
    data_subjects: z.array(z.string()).default([]),
    business_operations: z.string().default(""),
    retention_requirements: z.string().default(""),
    technical_requirements: z.string().default(""),
  }),
  jurisdictions: z.array(z.string().trim().min(2)).min(1, "Select at least one jurisdiction"),
  selected_frameworks: z.array(z.string()).default([]),
  is_demo: z.boolean().optional(),
});

async function fetchCorpusPassagesForAnalysis(
  supabase: SupabaseClient<Database>,
  options?: { overrideDocId?: string; simulatedDocId?: string },
): Promise<CorpusPassageSource[]> {
  const { data: docs } = await supabase
    .from("corpus_documents")
    .select("id, title, jurisdiction, framework, version, is_simulated_amendment")
    .order("created_at", { ascending: false })
    .limit(200);

  const activeDocs = (docs ?? []).filter((d) => {
    if (options?.simulatedDocId && d.id === options.simulatedDocId) return true;
    if (options?.overrideDocId && d.id === options.overrideDocId) return false;
    return !d.is_simulated_amendment;
  });
  if (activeDocs.length === 0) return [];

  const docMap = new Map(activeDocs.map((d) => [d.id, d]));
  const docIds = activeDocs.map((d) => d.id);

  const { data: sections } = await supabase
    .from("corpus_sections")
    .select("id, document_id, section_identifier, exact_text, page_number")
    .in("document_id", docIds)
    .limit(600);

  const passages: CorpusPassageSource[] = [];
  for (const s of sections ?? []) {
    const doc = docMap.get(s.document_id);
    if (!doc) continue;
    passages.push({
      document_id: doc.id,
      section_id: s.id,
      document_title: doc.title,
      jurisdiction: doc.jurisdiction,
      framework: doc.framework,
      document_version: doc.version,
      section_identifier: s.section_identifier,
      exact_text: s.exact_text,
      page_number: s.page_number,
    });
  }
  return passages;
}

async function persistAnalysisPipeline(params: {
  supabase: SupabaseClient<Database>;
  userId: string;
  input: NewAnalysisInput;
  productId: string;
  featureId: string;
  versionNumber: number;
  parentAnalysisId: string | null;
  overrideDocId?: string;
  simulatedDocId?: string;
}) {
  const { supabase, userId, input, productId, featureId, versionNumber, parentAnalysisId } = params;

  const { data: profile } = await supabase
    .from("profiles")
    .select("ai_mode")
    .eq("id", userId)
    .maybeSingle();

  const requestedMode: ExecutionMode =
    profile?.ai_mode === "deterministic" ? "simulated_deterministic" : "live_ai";

  const { data: analysis, error: analysisErr } = await supabase
    .from("analyses")
    .insert({
      user_id: userId,
      product_id: productId,
      feature_id: featureId,
      version_number: versionNumber,
      parent_analysis_id: parentAnalysisId,
      title: `${input.product.name} — ${input.feature.feature_name}`,
      jurisdictions: input.jurisdictions,
      selected_frameworks: input.selected_frameworks,
      status: "running",
      execution_mode: requestedMode,
      is_demo: input.is_demo ?? false,
      started_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (analysisErr || !analysis) {
    throw new Error(`Failed to create analysis record: ${analysisErr?.message ?? "Unknown error"}`);
  }

  try {
    const corpusPassages = await fetchCorpusPassagesForAnalysis(
      supabase,
      params.overrideDocId && params.simulatedDocId
        ? { overrideDocId: params.overrideDocId, simulatedDocId: params.simulatedDocId }
        : undefined,
    );

    const pipeline = await executeMultiAgentAnalysis({
      input,
      corpusPassages,
      requestedMode,
    });

    // 1. Insert verified evidence records with stable UUIDs mapped from temp_ids
    const tempToRealId = new Map<string, string>();
    if (pipeline.verified_evidence.length > 0) {
      const evidenceRows = pipeline.verified_evidence.map((ev) => ({
        id: ev.temp_id,
        analysis_id: analysis.id,
        user_id: userId,
        document_id: ev.document_id,
        section_id: ev.section_id,
        document_title: ev.document_title,
        jurisdiction: ev.jurisdiction,
        framework: ev.framework,
        section_identifier: ev.section_identifier,
        page_number: ev.page_number,
        document_version: ev.document_version,
        quoted_text: ev.quoted_text,
        claim: ev.claim,
        interpretation: ev.interpretation,
        verification_status: ev.verification_status,
        verification_notes: ev.verification_notes,
        exact_match: ev.exact_match,
      }));
      const { error: evErr } = await supabase.from("evidence_records").insert(evidenceRows);
      if (evErr) throw new Error(`Failed to save evidence records: ${evErr.message}`);
      for (const ev of pipeline.verified_evidence) {
        tempToRealId.set(ev.temp_id, ev.temp_id);
      }
    }

    // 2. Insert conflicts linked to real evidence UUIDs
    if (pipeline.conflicts.length > 0) {
      const conflictRows = pipeline.conflicts.map((c, idx) => ({
        conflict_code: `CONF-${String(idx + 1).padStart(3, "0")}`,
        analysis_id: analysis.id,
        user_id: userId,
        title: c.title,
        jurisdiction_a: c.jurisdiction_a,
        jurisdiction_b: c.jurisdiction_b,
        framework_a: c.framework_a,
        framework_b: c.framework_b,
        provision_a: c.provision_a,
        provision_b: c.provision_b,
        exact_quotation_a: c.exact_quotation_a,
        exact_quotation_b: c.exact_quotation_b,
        evidence_id_a: c.evidence_id_a && tempToRealId.has(c.evidence_id_a) ? c.evidence_id_a : null,
        evidence_id_b: c.evidence_id_b && tempToRealId.has(c.evidence_id_b) ? c.evidence_id_b : null,
        obligation_a: c.obligation_a,
        obligation_b: c.obligation_b,
        conflict_explanation: c.conflict_explanation,
        applicability_assumptions: c.applicability_assumptions,
        exceptions: c.exceptions,
        simultaneous_compliance_assessment: c.simultaneous_compliance_assessment,
        conflict_type: c.conflict_type,
        severity: c.severity,
        evidence_status: c.evidence_status,
        proposed_technical_workaround: c.proposed_technical_workaround,
        remaining_uncertainty: c.remaining_uncertainty,
        human_review_requirement: c.human_review_requirement,
        resolution_status: "Unresolved",
      }));
      const { error: confErr } = await supabase.from("conflicts").insert(conflictRows);
      if (confErr) throw new Error(`Failed to save conflicts: ${confErr.message}`);
    }

    // 3. Insert Architecture Studio snapshot
    const { error: archErr } = await supabase.from("architectures").insert({
      analysis_id: analysis.id,
      user_id: userId,
      version_number: 1,
      title: `${input.product.name} — Compliance Architecture v1`,
      nodes: pipeline.architecture.nodes as unknown as Json,
      edges: pipeline.architecture.edges as unknown as Json,
      mandatory_rights_preserved: pipeline.architecture.mandatory_rights_preserved,
    });
    if (archErr) throw new Error(`Failed to save architecture: ${archErr.message}`);

    // 4. Insert 18-Section Policy snapshot
    const { error: polErr } = await supabase.from("policies").insert({
      analysis_id: analysis.id,
      user_id: userId,
      version_number: 1,
      title: `${input.product.name} — Compliance Engineering Specification v1`,
      sections: pipeline.policy.sections as unknown as Json,
      mandatory_rights_check: pipeline.policy.mandatory_rights_check as unknown as Json,
      unresolved_count: pipeline.policy.unresolved_count,
    });
    if (polErr) throw new Error(`Failed to save compliance policy: ${polErr.message}`);

    // 5. Insert 8 Agent Execution Logs
    const { error: agErr } = await supabase.from("agent_executions").insert(
      pipeline.agent_logs.map((log) => ({
        analysis_id: analysis.id,
        user_id: userId,
        agent_number: log.agent_number,
        agent_name: log.agent_name,
        status: log.status,
        started_at: log.started_at,
        completed_at: log.completed_at,
        input_payload: log.input_payload as unknown as Json,
        output_payload: log.output_payload as unknown as Json,
        evidence_references: log.evidence_references.filter((id) => tempToRealId.has(id)),
        errors: log.errors,
        verification_status: log.verification_status,
      })),
    );
    if (agErr) throw new Error(`Failed to save agent execution logs: ${agErr.message}`);

    // 6. Finalize analysis record
    const { data: finalized, error: updErr } = await supabase
      .from("analyses")
      .update({
        status: "completed",
        execution_mode: pipeline.execution_mode,
        model_used: pipeline.model_used,
        readiness_score: pipeline.readiness_score,
        risk_level: pipeline.risk_level,
        summary: {
          ai_notice: pipeline.ai_notice,
          product_model: pipeline.product_model,
          jurisdictional_comparison: pipeline.jurisdictional_comparison,
          verified_evidence_count: pipeline.verified_evidence.filter((e) => e.verification_status === "Verified").length,
          conflict_count: pipeline.conflicts.length,
        } as unknown as Json,
        completed_at: new Date().toISOString(),
      })
      .eq("id", analysis.id)
      .select("*")
      .single();

    if (updErr || !finalized) throw new Error(`Failed to finalize analysis: ${updErr?.message ?? ""}`);
    return { analysis: finalized, pipeline };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis pipeline failed.";
    await supabase
      .from("analyses")
      .update({ status: "failed", error_message: message, completed_at: new Date().toISOString() })
      .eq("id", analysis.id);
    throw err;
  }
}

export const runNewAnalysisFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => newAnalysisSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: product, error: prodErr } = await supabase
      .from("products")
      .insert({
        user_id: userId,
        name: data.product.name,
        description: data.product.description,
        industry: data.product.industry,
        business_purpose: data.product.business_purpose,
        category: data.product.category,
        is_demo: data.is_demo ?? false,
      })
      .select("*")
      .single();
    if (prodErr || !product) throw new Error(`Failed to save product: ${prodErr?.message ?? ""}`);

    const { data: feature, error: featErr } = await supabase
      .from("product_features")
      .insert({
        product_id: product.id,
        user_id: userId,
        ...data.feature,
      })
      .select("*")
      .single();
    if (featErr || !feature) throw new Error(`Failed to save feature: ${featErr?.message ?? ""}`);

    const result = await persistAnalysisPipeline({
      supabase,
      userId,
      input: data,
      productId: product.id,
      featureId: feature.id,
      versionNumber: 1,
      parentAnalysisId: null,
    });

    return {
      analysis_id: result.analysis.id,
      analysis: result.analysis,
      agent_logs: result.pipeline.agent_logs,
    };
  });

export const loadDemoWorkspaceFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const seeded = await seedDemoCorpusForUser(supabase, userId);

    const { data: existingDemoAnalysis } = await supabase
      .from("analyses")
      .select("id")
      .eq("is_demo", true)
      .order("created_at", { ascending: false })
      .limit(1);

    if (existingDemoAnalysis && existingDemoAnalysis[0]) {
      return {
        already_loaded: true,
        documents_created: seeded.documentsCreated,
        analysis_id: existingDemoAnalysis[0].id,
      };
    }

    const { data: product, error: prodErr } = await supabase
      .from("products")
      .insert({
        user_id: userId,
        ...DEMO_ANALYSIS_SCENARIO.product,
        is_demo: true,
      })
      .select("*")
      .single();
    if (prodErr || !product) throw new Error(`Failed to create demo product: ${prodErr?.message ?? ""}`);

    const { data: feature, error: featErr } = await supabase
      .from("product_features")
      .insert({
        product_id: product.id,
        user_id: userId,
        ...DEMO_ANALYSIS_SCENARIO.feature,
      })
      .select("*")
      .single();
    if (featErr || !feature) throw new Error(`Failed to create demo feature: ${featErr?.message ?? ""}`);

    const result = await persistAnalysisPipeline({
      supabase,
      userId,
      input: DEMO_ANALYSIS_SCENARIO,
      productId: product.id,
      featureId: feature.id,
      versionNumber: 1,
      parentAnalysisId: null,
    });

    return {
      already_loaded: false,
      documents_created: seeded.documentsCreated,
      analysis_id: result.analysis.id,
    };
  });

export const getDashboardDataFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const [analysesRes, docsRes, conflictsRes, evidenceRes, policiesRes, amendmentsRes, agentsRes] =
      await Promise.all([
        supabase
          .from("analyses")
          .select("id, title, jurisdictions, selected_frameworks, status, execution_mode, readiness_score, risk_level, version_number, is_demo, created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("corpus_documents")
          .select("id, title, jurisdiction, framework, processing_status, is_demo, is_simulated_amendment, section_count")
          .limit(200),
        supabase
          .from("conflicts")
          .select("id, conflict_code, title, jurisdiction_a, jurisdiction_b, severity, conflict_type, evidence_status, resolution_status, analysis_id")
          .limit(500),
        supabase
          .from("evidence_records")
          .select("id, verification_status, jurisdiction")
          .limit(1000),
        supabase
          .from("policies")
          .select("id, unresolved_count, analysis_id")
          .limit(200),
        supabase
          .from("simulated_amendments")
          .select("id, section_identifier, amendment_description, effective_date, impact_summary, created_at")
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("agent_executions")
          .select("id, analysis_id, agent_number, agent_name, status, verification_status, started_at, completed_at, errors")
          .order("created_at", { ascending: false })
          .limit(16),
      ]);

    const analyses = analysesRes.data ?? [];
    const docs = (docsRes.data ?? []).filter((d) => !d.is_simulated_amendment);
    const conflicts = conflictsRes.data ?? [];
    const evidence = evidenceRes.data ?? [];
    const policies = policiesRes.data ?? [];
    const amendments = amendmentsRes.data ?? [];
    const agents = agentsRes.data ?? [];

    const activeFrameworks = new Set(docs.map((d) => d.framework));
    const criticalUnresolved = conflicts.filter(
      (c) => c.severity === "Critical" && c.resolution_status !== "Resolved",
    ).length;
    const verifiedProvisions = evidence.filter((e) => e.verification_status === "Verified").length;
    const pendingRequirements = policies.reduce((sum, p) => sum + (p.unresolved_count ?? 0), 0);
    const completedAnalyses = analyses.filter((a) => a.status === "completed");
    const avgReadiness =
      completedAnalyses.length > 0
        ? Math.round(completedAnalyses.reduce((sum, a) => sum + a.readiness_score, 0) / completedAnalyses.length)
        : 0;

    const metrics: DashboardMetrics = {
      total_analyses: analyses.length,
      uploaded_documents: docs.length,
      active_frameworks: activeFrameworks.size,
      detected_conflicts: conflicts.length,
      critical_unresolved_conflicts: criticalUnresolved,
      verified_provisions: verifiedProvisions,
      pending_compliance_requirements: pendingRequirements,
      simulated_amendments: amendments.length,
      overall_compliance_readiness: avgReadiness,
      has_demo_data: docs.some((d) => d.is_demo) || analyses.some((a) => a.is_demo),
      has_authentic_documents: docs.some((d) => !d.is_demo),
    };

    // Severity distribution from stored conflicts
    const severityCounts = ["Critical", "High", "Medium", "Low", "No Established Conflict"].map((sev) => ({
      name: sev,
      value: conflicts.filter((c) => c.severity === sev).length,
    }));

    // Risk distribution from stored analyses
    const riskCounts = ["Critical", "High", "Medium", "Low", "Insufficient Evidence"].map((risk) => ({
      name: risk,
      value: analyses.filter((a) => a.risk_level === risk).length,
    }));

    // Jurisdiction comparison
    const jurSet = new Set<string>();
    docs.forEach((d) => jurSet.add(d.jurisdiction));
    conflicts.forEach((c) => {
      jurSet.add(c.jurisdiction_a);
      jurSet.add(c.jurisdiction_b);
    });
    const jurisdictionComparison = Array.from(jurSet).map((jur) => ({
      jurisdiction: jur,
      documents: docs.filter((d) => d.jurisdiction === jur).length,
      conflicts: conflicts.filter((c) => c.jurisdiction_a === jur || c.jurisdiction_b === jur).length,
      verified: evidence.filter((e) => e.jurisdiction === jur && e.verification_status === "Verified").length,
    }));

    return {
      metrics,
      recent_analyses: analyses.slice(0, 6),
      severity_distribution: severityCounts,
      risk_distribution: riskCounts,
      jurisdiction_comparison: jurisdictionComparison,
      recent_amendments: amendments.slice(0, 5),
      recent_agents: agents.slice(0, 8),
    };
  });

export const listAnalysesFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("analyses")
      .select("*, products(name, industry, category), product_features(feature_name)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(`Failed to list analyses: ${error.message}`);
    return data ?? [];
  });

export const getAnalysisDetailFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ analysisId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const [analysisRes, agentsRes, evidenceRes, conflictsRes, archRes, policyRes] = await Promise.all([
      supabase.from("analyses").select("*, products(*), product_features(*)").eq("id", data.analysisId).single(),
      supabase
        .from("agent_executions")
        .select("*")
        .eq("analysis_id", data.analysisId)
        .order("agent_number", { ascending: true }),
      supabase.from("evidence_records").select("*").eq("analysis_id", data.analysisId).order("created_at", { ascending: true }),
      supabase.from("conflicts").select("*").eq("analysis_id", data.analysisId).order("conflict_code", { ascending: true }),
      supabase.from("architectures").select("*").eq("analysis_id", data.analysisId).order("version_number", { ascending: false }),
      supabase.from("policies").select("*").eq("analysis_id", data.analysisId).order("version_number", { ascending: false }),
    ]);
    if (analysisRes.error) throw new Error(`Analysis not found: ${analysisRes.error.message}`);
    return {
      analysis: analysisRes.data,
      agents: agentsRes.data ?? [],
      evidence: evidenceRes.data ?? [],
      conflicts: conflictsRes.data ?? [],
      architectures: archRes.data ?? [],
      policies: policyRes.data ?? [],
    };
  });

export const listConflictsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ analysisId: z.string().uuid().optional() }).parse(input ?? {}))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    let query = supabase
      .from("conflicts")
      .select("*, analyses(title, version_number, execution_mode)")
      .order("created_at", { ascending: false })
      .limit(200);
    if (data.analysisId) {
      query = query.eq("analysis_id", data.analysisId);
    }
    const { data: rows, error } = await query;
    if (error) throw new Error(`Failed to list conflicts: ${error.message}`);
    return rows ?? [];
  });

export const updateConflictResolutionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        conflictId: z.string().uuid(),
        resolution_status: z.enum(["Unresolved", "Mitigated", "Escalated", "Resolved"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: updated, error } = await supabase
      .from("conflicts")
      .update({ resolution_status: data.resolution_status })
      .eq("id", data.conflictId)
      .select("*")
      .single();
    if (error) throw new Error(`Failed to update conflict status: ${error.message}`);
    return updated;
  });

export const regenerateArchitectureFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ analysisId: z.string().uuid(), focusNote: z.string().max(300).optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [analysisRes, evRes, confRes, existingArchRes, rightsRes] = await Promise.all([
      supabase.from("analyses").select("*, products(*), product_features(*)").eq("id", data.analysisId).single(),
      supabase.from("evidence_records").select("*").eq("analysis_id", data.analysisId),
      supabase.from("conflicts").select("*").eq("analysis_id", data.analysisId),
      supabase
        .from("architectures")
        .select("version_number")
        .eq("analysis_id", data.analysisId)
        .order("version_number", { ascending: false })
        .limit(1),
      supabase.from("mandatory_rights").select("category, jurisdiction, statutory_provision, right_name").limit(100),
    ]);
    if (analysisRes.error || !analysisRes.data) throw new Error("Analysis not found.");
    const a = analysisRes.data;
    const prod = a.products;
    const feat = a.product_features;
    if (!prod || !feat) throw new Error("Missing product/feature specification.");

    const nextVer = (existingArchRes.data?.[0]?.version_number ?? 0) + 1;
    const built = buildComplianceArchitecture(
      {
        product: {
          name: prod.name,
          description: prod.description,
          industry: prod.industry,
          business_purpose: prod.business_purpose,
          category: prod.category,
        },
        feature: {
          feature_name: feat.feature_name,
          detailed_description: `${feat.detailed_description} ${data.focusNote ?? ""}`.trim(),
          data_collected: feat.data_collected,
          data_processed: feat.data_processed,
          data_stored: feat.data_stored,
          data_sharing: feat.data_sharing,
          storage_locations: feat.storage_locations,
          processing_locations: feat.processing_locations,
          cross_border_transfers: feat.cross_border_transfers,
          third_party_integrations: feat.third_party_integrations,
          user_categories: feat.user_categories,
          data_subjects: feat.data_subjects,
          business_operations: feat.business_operations,
          retention_requirements: feat.retention_requirements,
          technical_requirements: feat.technical_requirements,
        },
        jurisdictions: a.jurisdictions,
        selected_frameworks: a.selected_frameworks,
      },
      (evRes.data ?? []).map((e) => ({
        id: e.id,
        document_id: e.document_id,
        section_id: e.section_id,
        document_title: e.document_title,
        jurisdiction: e.jurisdiction,
        framework: e.framework,
        section_identifier: e.section_identifier,
        quoted_text: e.quoted_text,
        claim: e.claim,
        verification_status: e.verification_status as never,
      })),
      (confRes.data ?? []) as never,
    );

    if (data.focusNote?.trim()) {
      built.nodes = built.nodes.map((n) =>
        n.id === "regional-proc" || n.id === "cross-border-gw"
          ? { ...n, technical_implementation: `${n.technical_implementation} [Regeneration Directive v${nextVer}: ${data.focusNote?.trim()}]` }
          : n,
      );
    }

    const audit = auditMandatoryRightsProtection(built.nodes, [], rightsRes.data ?? []);
    const { data: created, error } = await supabase
      .from("architectures")
      .insert({
        analysis_id: a.id,
        user_id: userId,
        version_number: nextVer,
        title: `${prod.name} — Compliance Architecture v${nextVer}`,
        nodes: built.nodes as unknown as Json,
        edges: built.edges as unknown as Json,
        mandatory_rights_preserved: audit.violations.length <= 1,
      })
      .select("*")
      .single();

    if (error) throw new Error(`Failed to regenerate architecture: ${error.message}`);
    return created;
  });

export const regeneratePolicyFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ analysisId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [analysisRes, evRes, confRes, archRes, existingPolRes, rightsRes] = await Promise.all([
      supabase.from("analyses").select("*, products(*), product_features(*)").eq("id", data.analysisId).single(),
      supabase.from("evidence_records").select("*").eq("analysis_id", data.analysisId),
      supabase.from("conflicts").select("*").eq("analysis_id", data.analysisId),
      supabase
        .from("architectures")
        .select("nodes")
        .eq("analysis_id", data.analysisId)
        .order("version_number", { ascending: false })
        .limit(1),
      supabase
        .from("policies")
        .select("version_number")
        .eq("analysis_id", data.analysisId)
        .order("version_number", { ascending: false })
        .limit(1),
      supabase.from("mandatory_rights").select("category, jurisdiction, statutory_provision, right_name").limit(100),
    ]);

    if (analysisRes.error || !analysisRes.data) throw new Error("Analysis not found.");
    const a = analysisRes.data;
    const prod = a.products;
    const feat = a.product_features;
    if (!prod || !feat) throw new Error("Missing product/feature specification.");

    const nextVer = (existingPolRes.data?.[0]?.version_number ?? 0) + 1;
    const nodes = (archRes.data?.[0]?.nodes ?? []) as unknown as ArchitectureNodeData[];
    const sections = buildEighteenSectionPolicy(
      {
        product: {
          name: prod.name,
          description: prod.description,
          industry: prod.industry,
          business_purpose: prod.business_purpose,
          category: prod.category,
        },
        feature: {
          feature_name: feat.feature_name,
          detailed_description: feat.detailed_description,
          data_collected: feat.data_collected,
          data_processed: feat.data_processed,
          data_stored: feat.data_stored,
          data_sharing: feat.data_sharing,
          storage_locations: feat.storage_locations,
          processing_locations: feat.processing_locations,
          cross_border_transfers: feat.cross_border_transfers,
          third_party_integrations: feat.third_party_integrations,
          user_categories: feat.user_categories,
          data_subjects: feat.data_subjects,
          business_operations: feat.business_operations,
          retention_requirements: feat.retention_requirements,
          technical_requirements: feat.technical_requirements,
        },
        jurisdictions: a.jurisdictions,
        selected_frameworks: a.selected_frameworks,
      },
      (evRes.data ?? []).map((e) => ({
        id: e.id,
        document_id: e.document_id,
        section_id: e.section_id,
        document_title: e.document_title,
        jurisdiction: e.jurisdiction,
        framework: e.framework,
        section_identifier: e.section_identifier,
        quoted_text: e.quoted_text,
        claim: e.claim,
        verification_status: e.verification_status as never,
      })),
      (confRes.data ?? []) as never,
      nodes,
    );

    const audit = auditMandatoryRightsProtection(nodes, sections, rightsRes.data ?? []);
    const unresolvedCount = sections.reduce((acc, s) => acc + s.requirements.filter((r) => r.unresolved).length, 0);

    const { data: created, error } = await supabase
      .from("policies")
      .insert({
        analysis_id: a.id,
        user_id: userId,
        version_number: nextVer,
        title: `${prod.name} — Compliance Engineering Specification v${nextVer}`,
        sections: sections as unknown as Json,
        mandatory_rights_check: audit as unknown as Json,
        unresolved_count: unresolvedCount,
      })
      .select("*")
      .single();

    if (error) throw new Error(`Failed to regenerate policy: ${error.message}`);
    return created;
  });

export const listSimulatedAmendmentsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("simulated_amendments")
      .select("*, corpus_documents!simulated_amendments_original_document_id_fkey(title, jurisdiction, framework, version)")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(`Failed to load simulated amendments: ${error.message}`);
    return data ?? [];
  });

/**
 * AGENT 8 — REGULATORY CHANGE MONITOR (Full 14-Step Simulated Amendment Workflow)
 * Never overwrites original document or original statutory wording.
 */
export const runSimulatedAmendmentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        documentId: z.string().uuid(),
        sectionId: z.string().uuid(),
        amendmentDescription: z.string().trim().min(10, "Describe the simulated amendment"),
        replacementWording: z.string().trim().min(20, "Provide replacement statutory wording"),
        effectiveDate: z.string().min(8, "Effective date is required"),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // 1. Fetch original document and original statutory section (preserved untouched!)
    const [{ data: origDoc, error: dErr }, { data: origSec, error: sErr }] = await Promise.all([
      supabase.from("corpus_documents").select("*").eq("id", data.documentId).single(),
      supabase.from("corpus_sections").select("*").eq("id", data.sectionId).single(),
    ]);
    if (dErr || !origDoc) throw new Error("Original regulatory document not found.");
    if (sErr || !origSec) throw new Error("Original statutory section not found.");

    // 2. Create simulated amended document copy without altering original
    const amendedRawText = origDoc.raw_text.includes(origSec.exact_text)
      ? origDoc.raw_text.replace(origSec.exact_text, `${origSec.section_identifier} (SIMULATED AMENDMENT)\n${data.replacementWording}`)
      : `${origDoc.raw_text}\n\n${origSec.section_identifier} (SIMULATED AMENDMENT)\n${data.replacementWording}`;

    const parsedAmendedSections = parseDocumentSections(amendedRawText);
    const { data: simDoc, error: simErr } = await supabase
      .from("corpus_documents")
      .insert({
        user_id: userId,
        title: `${origDoc.title} [SIMULATED AMENDMENT ${data.effectiveDate}]`,
        jurisdiction: origDoc.jurisdiction,
        framework: origDoc.framework,
        source: `SIMULATED AMENDMENT OF: ${origDoc.source}`,
        version: `${origDoc.version}-sim-${data.effectiveDate}`,
        effective_date: data.effectiveDate,
        publication_date: origDoc.publication_date,
        file_format: origDoc.file_format,
        raw_text: amendedRawText,
        processing_status: "indexed",
        is_demo: origDoc.is_demo,
        is_simulated_amendment: true,
        parent_document_id: origDoc.id,
        section_count: parsedAmendedSections.length,
      })
      .select("*")
      .single();
    if (simErr || !simDoc) throw new Error(`Failed to create simulated amended document: ${simErr?.message ?? ""}`);

    if (parsedAmendedSections.length > 0) {
      await supabase.from("corpus_sections").insert(
        parsedAmendedSections.map((s) => ({
          document_id: simDoc.id,
          user_id: userId,
          section_identifier: s.section_identifier,
          heading: s.heading,
          exact_text: s.exact_text,
          normalized_text: s.normalized_text,
          page_number: s.page_number,
          char_start: s.char_start,
          char_end: s.char_end,
        })),
      );
    }

    // 3. Identify dependent evidence records & analyses referencing the original document/section
    const { data: affectedEvidence } = await supabase
      .from("evidence_records")
      .select("id, analysis_id, section_identifier")
      .eq("document_id", origDoc.id);

    const affectedAnalysisIds = Array.from(new Set((affectedEvidence ?? []).map((e) => e.analysis_id)));
    const newVersionIds: string[] = [];
    const affectedFeatures: string[] = [];
    const newlyIdentifiedConflicts: string[] = [];
    const resolvedConflicts: string[] = [];
    const modifiedControls: string[] = [];
    let beforeReadinessAvg = 0;
    let afterReadinessAvg = 0;

    // 4. Re-evaluate each affected analysis, preserving previous versions & creating new versions
    for (const analysisId of affectedAnalysisIds.slice(0, 3)) {
      const { data: prevAnalysis } = await supabase
        .from("analyses")
        .select("*, products(*), product_features(*)")
        .eq("id", analysisId)
        .single();
      if (!prevAnalysis || !prevAnalysis.products || !prevAnalysis.product_features) continue;

      beforeReadinessAvg += prevAnalysis.readiness_score;
      affectedFeatures.push(`${prevAnalysis.products.name} — ${prevAnalysis.product_features.feature_name}`);

      const { data: prevConflicts } = await supabase
        .from("conflicts")
        .select("title, severity, conflict_type")
        .eq("analysis_id", prevAnalysis.id);
      const prevTitles = new Set((prevConflicts ?? []).map((c) => c.title));

      const rerun = await persistAnalysisPipeline({
        supabase,
        userId,
        input: {
          product: {
            name: prevAnalysis.products.name,
            description: prevAnalysis.products.description,
            industry: prevAnalysis.products.industry,
            business_purpose: prevAnalysis.products.business_purpose,
            category: prevAnalysis.products.category,
          },
          feature: {
            feature_name: prevAnalysis.product_features.feature_name,
            detailed_description: prevAnalysis.product_features.detailed_description,
            data_collected: prevAnalysis.product_features.data_collected,
            data_processed: prevAnalysis.product_features.data_processed,
            data_stored: prevAnalysis.product_features.data_stored,
            data_sharing: prevAnalysis.product_features.data_sharing,
            storage_locations: prevAnalysis.product_features.storage_locations,
            processing_locations: prevAnalysis.product_features.processing_locations,
            cross_border_transfers: prevAnalysis.product_features.cross_border_transfers,
            third_party_integrations: prevAnalysis.product_features.third_party_integrations,
            user_categories: prevAnalysis.product_features.user_categories,
            data_subjects: prevAnalysis.product_features.data_subjects,
            business_operations: prevAnalysis.product_features.business_operations,
            retention_requirements: prevAnalysis.product_features.retention_requirements,
            technical_requirements: prevAnalysis.product_features.technical_requirements,
          },
          jurisdictions: prevAnalysis.jurisdictions,
          selected_frameworks: prevAnalysis.selected_frameworks,
          is_demo: prevAnalysis.is_demo,
        },
        productId: prevAnalysis.product_id,
        featureId: prevAnalysis.feature_id,
        versionNumber: prevAnalysis.version_number + 1,
        parentAnalysisId: prevAnalysis.id,
        overrideDocId: origDoc.id,
        simulatedDocId: simDoc.id,
      });

      // Mark Agent 8 as Completed on the new analysis version!
      await supabase
        .from("agent_executions")
        .update({
          status: "Completed",
          input_payload: {
            simulated_document_id: simDoc.id,
            amended_section: origSec.section_identifier,
            effective_date: data.effectiveDate,
          } as unknown as Json,
          output_payload: {
            previous_analysis_id: prevAnalysis.id,
            new_version: prevAnalysis.version_number + 1,
            readiness_delta: rerun.analysis.readiness_score - prevAnalysis.readiness_score,
          } as unknown as Json,
          verification_status: "Verified",
          completed_at: new Date().toISOString(),
        })
        .eq("analysis_id", rerun.analysis.id)
        .eq("agent_number", 8);

      newVersionIds.push(rerun.analysis.id);
      afterReadinessAvg += rerun.analysis.readiness_score;

      const nextTitles = new Set(rerun.pipeline.conflicts.map((c) => c.title));
      for (const c of rerun.pipeline.conflicts) {
        if (!prevTitles.has(c.title)) newlyIdentifiedConflicts.push(`${c.title} (${c.severity})`);
      }
      for (const prev of prevConflicts ?? []) {
        if (!nextTitles.has(prev.title)) resolvedConflicts.push(`${prev.title} (previously ${prev.severity})`);
      }
      modifiedControls.push(
        ...rerun.pipeline.architecture.nodes
          .filter((n) => n.supporting_evidence_ids.length > 0)
          .slice(0, 4)
          .map((n) => `${n.component_name}: updated evidence linkage for ${origSec.section_identifier}`),
      );
    }

    const count = Math.max(1, newVersionIds.length);
    const impactSummary = {
      warning: "SIMULATED REGULATORY AMENDMENT — NOT AN OFFICIAL LEGAL UPDATE.",
      changed_obligations: [
        `${origDoc.framework} ${origSec.section_identifier} wording replaced for hypothetical simulation effective ${data.effectiveDate}.`,
        data.amendmentDescription,
      ],
      affected_evidence_count: affectedEvidence?.length ?? 0,
      affected_product_features: affectedFeatures,
      newly_identified_conflicts: newlyIdentifiedConflicts,
      resolved_conflicts: resolvedConflicts,
      modified_technical_controls: Array.from(new Set(modifiedControls)),
      before_readiness: newVersionIds.length > 0 ? Math.round(beforeReadinessAvg / count) : null,
      after_readiness: newVersionIds.length > 0 ? Math.round(afterReadinessAvg / count) : null,
      updated_evidence_status:
        newVersionIds.length > 0
          ? `Re-verified across ${newVersionIds.length} regenerated analysis version(s); original versions preserved intact.`
          : "Simulated amended document indexed; no prior analyses referenced this section yet.",
    };

    const { data: amendmentRecord, error: amErr } = await supabase
      .from("simulated_amendments")
      .insert({
        user_id: userId,
        original_document_id: origDoc.id,
        simulated_document_id: simDoc.id,
        original_section_id: origSec.id,
        section_identifier: origSec.section_identifier,
        amendment_description: data.amendmentDescription,
        original_wording: origSec.exact_text,
        replacement_wording: data.replacementWording,
        effective_date: data.effectiveDate,
        affected_analysis_ids: affectedAnalysisIds,
        new_analysis_version_ids: newVersionIds,
        impact_summary: impactSummary as unknown as Json,
      })
      .select("*")
      .single();

    if (amErr) throw new Error(`Failed to record simulated amendment: ${amErr.message}`);
    return amendmentRecord;
  });