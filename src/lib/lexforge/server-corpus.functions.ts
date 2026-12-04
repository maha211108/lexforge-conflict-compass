import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseDocumentSections } from "./document-parser";
import { detectMandatoryRightsFromCorpus } from "./mandatory-rights";
import { DEMO_CORPUS_DOCUMENTS } from "./demo-corpus";
import { LEXFORGE_GEMINI_MODEL } from "./agent-engine";
import type { Json } from "@/integrations/supabase/types";

export const getServiceHealthFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const aiConfigured = Boolean(process.env["LOVABLE_API_KEY"]);
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, organization, job_role, ai_mode, strict_citation_mode, email")
      .eq("id", userId)
      .maybeSingle();

    return {
      database_connected: true,
      ai_provider_configured: aiConfigured,
      ai_model: aiConfigured ? LEXFORGE_GEMINI_MODEL : null,
      operating_mode: profile?.ai_mode === "deterministic" || !aiConfigured ? "simulated_deterministic" : "live_ai",
      strict_citation_mode: profile?.strict_citation_mode ?? true,
      profile: profile ?? {
        display_name: "",
        organization: "",
        job_role: "Compliance Engineer",
        ai_mode: "live",
        strict_citation_mode: true,
        email: null,
      },
    };
  });

export const updateUserProfileFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        display_name: z.string().trim().min(1).max(120),
        organization: z.string().trim().max(140),
        job_role: z.string().trim().max(100),
        ai_mode: z.enum(["live", "deterministic"]),
        strict_citation_mode: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: updated, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: userId,
          display_name: data.display_name,
          organization: data.organization,
          job_role: data.job_role,
          ai_mode: data.ai_mode,
          strict_citation_mode: data.strict_citation_mode,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      )
      .select("*")
      .single();

    if (error) throw new Error(`Failed to update profile: ${error.message}`);
    return updated;
  });

export const listCorpusDocumentsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("corpus_documents")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(`Failed to load corpus documents: ${error.message}`);
    return data ?? [];
  });

export const getDocumentWithSectionsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ documentId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const [{ data: doc, error: docErr }, { data: sections, error: secErr }] = await Promise.all([
      supabase.from("corpus_documents").select("*").eq("id", data.documentId).single(),
      supabase
        .from("corpus_sections")
        .select("id, document_id, section_identifier, heading, exact_text, normalized_text, page_number, char_start, char_end")
        .eq("document_id", data.documentId)
        .order("char_start", { ascending: true })
        .limit(500),
    ]);
    if (docErr) throw new Error(`Document not found: ${docErr.message}`);
    if (secErr) throw new Error(`Failed to load document sections: ${secErr.message}`);
    return { document: doc, sections: sections ?? [] };
  });

const createDocSchema = z.object({
  title: z.string().trim().min(2, "Document title is required").max(260),
  jurisdiction: z.string().trim().min(2, "Jurisdiction is required").max(100),
  framework: z.string().trim().min(2, "Regulatory framework is required").max(160),
  source: z.string().trim().max(300).default(""),
  version: z.string().trim().max(60).default("1.0"),
  effective_date: z.string().nullable().optional(),
  publication_date: z.string().nullable().optional(),
  file_format: z.enum(["PDF", "DOCX", "TXT", "CSV", "MANUAL"]).default("MANUAL"),
  storage_path: z.string().nullable().optional(),
  raw_text: z.string().trim().min(20, "Statutory text must be at least 20 characters"),
  manual_section_identifiers: z.array(z.string()).optional(),
  is_demo: z.boolean().optional(),
});

export const createCorpusDocumentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createDocSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const parsedSections = parseDocumentSections(data.raw_text, data.manual_section_identifiers);
    const status = parsedSections.length > 0 ? "indexed" : "failed";

    const { data: doc, error: docErr } = await supabase
      .from("corpus_documents")
      .insert({
        user_id: userId,
        title: data.title,
        jurisdiction: data.jurisdiction,
        framework: data.framework,
        source: data.source,
        version: data.version || "1.0",
        effective_date: data.effective_date || null,
        publication_date: data.publication_date || null,
        file_format: data.file_format,
        storage_path: data.storage_path ?? null,
        raw_text: data.raw_text,
        processing_status: status,
        processing_error: status === "failed" ? "No extractable statutory sections found." : null,
        is_demo: data.is_demo ?? false,
        section_count: parsedSections.length,
      })
      .select("*")
      .single();

    if (docErr || !doc) throw new Error(`Failed to save document: ${docErr?.message ?? "Unknown error"}`);

    if (parsedSections.length > 0) {
      const { data: insertedSections, error: secErr } = await supabase
        .from("corpus_sections")
        .insert(
          parsedSections.map((s) => ({
            document_id: doc.id,
            user_id: userId,
            section_identifier: s.section_identifier,
            heading: s.heading,
            exact_text: s.exact_text,
            normalized_text: s.normalized_text,
            page_number: s.page_number,
            char_start: s.char_start,
            char_end: s.char_end,
          })),
        )
        .select("id, document_id, section_identifier, exact_text");

      if (secErr) {
        await supabase
          .from("corpus_documents")
          .update({ processing_status: "failed", processing_error: secErr.message })
          .eq("id", doc.id);
        throw new Error(`Failed to index sections: ${secErr.message}`);
      }

      // Automatically register verified mandatory statutory rights from newly indexed sections
      const detectedRights = detectMandatoryRightsFromCorpus(
        (insertedSections ?? []).map((s) => ({
          section_id: s.id,
          document_id: s.document_id,
          jurisdiction: doc.jurisdiction,
          framework: doc.framework,
          section_identifier: s.section_identifier,
          exact_text: s.exact_text,
        })),
      );
      if (detectedRights.length > 0) {
        await supabase.from("mandatory_rights").insert(
          detectedRights.map((r) => ({
            user_id: userId,
            right_code: r.right_code,
            jurisdiction: r.jurisdiction,
            framework: r.framework,
            right_name: r.right_name,
            category: r.category,
            statutory_provision: r.statutory_provision,
            exact_statutory_evidence: r.exact_statutory_evidence,
            document_id: r.document_id,
            section_id: r.section_id,
            evidence_status: "Verified",
            non_waivable: true,
            safeguard_rule: r.safeguard_rule,
            is_demo: data.is_demo ?? false,
          })),
        );
      }
    }

    return { document: doc, sections_indexed: parsedSections.length };
  });

export const reprocessCorpusDocumentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ documentId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: doc, error } = await supabase
      .from("corpus_documents")
      .select("*")
      .eq("id", data.documentId)
      .single();
    if (error || !doc) throw new Error("Document not found for reprocessing.");

    await supabase.from("corpus_sections").delete().eq("document_id", doc.id);
    const sections = parseDocumentSections(doc.raw_text);
    if (sections.length === 0) {
      await supabase
        .from("corpus_documents")
        .update({ processing_status: "failed", processing_error: "No sections detected during reprocessing.", section_count: 0 })
        .eq("id", doc.id);
      throw new Error("Reprocessing failed: no statutory sections detected.");
    }

    const { error: insertErr } = await supabase.from("corpus_sections").insert(
      sections.map((s) => ({
        document_id: doc.id,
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
    if (insertErr) throw new Error(`Section re-indexing failed: ${insertErr.message}`);

    await supabase
      .from("corpus_documents")
      .update({
        processing_status: "indexed",
        processing_error: null,
        section_count: sections.length,
        updated_at: new Date().toISOString(),
      })
      .eq("id", doc.id);

    return { documentId: doc.id, sections_indexed: sections.length };
  });

export const deleteCorpusDocumentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ documentId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: doc } = await supabase
      .from("corpus_documents")
      .select("storage_path")
      .eq("id", data.documentId)
      .maybeSingle();

    if (doc?.storage_path) {
      await supabase.storage.from("corpus-documents").remove([doc.storage_path]);
    }
    const { error } = await supabase.from("corpus_documents").delete().eq("id", data.documentId);
    if (error) throw new Error(`Failed to delete document: ${error.message}`);
    return { deleted: true };
  });

export const searchCorpusSectionsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        query: z.string().default(""),
        jurisdictions: z.array(z.string()).optional(),
        frameworks: z.array(z.string()).optional(),
        include_simulated: z.boolean().optional(),
        limit: z.number().int().min(1).max(100).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: rows, error } = await supabase.rpc("search_corpus_sections", {
      p_query: data.query,
      p_jurisdictions: data.jurisdictions && data.jurisdictions.length > 0 ? data.jurisdictions : undefined,
      p_frameworks: data.frameworks && data.frameworks.length > 0 ? data.frameworks : undefined,
      p_include_simulated: data.include_simulated ?? false,
      p_limit: data.limit ?? 40,
    });
    if (error) throw new Error(`Corpus full-text search failed: ${error.message}`);
    return rows ?? [];
  });

export const listMandatoryRightsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("mandatory_rights")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(`Failed to load mandatory rights: ${error.message}`);
    return data ?? [];
  });

export const createMandatoryRightFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        jurisdiction: z.string().trim().min(2),
        framework: z.string().trim().min(2),
        right_name: z.string().trim().min(3),
        category: z.string().trim().min(2),
        statutory_provision: z.string().trim().min(2),
        exact_statutory_evidence: z.string().trim().min(15),
        safeguard_rule: z.string().trim().min(10),
        document_id: z.string().uuid().nullable().optional(),
        section_id: z.string().uuid().nullable().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const jCode = data.jurisdiction.slice(0, 2).toUpperCase();
    const rightCode = `MR-${jCode}-${Math.floor(100 + Math.random() * 900)}`;
    const { data: created, error } = await supabase
      .from("mandatory_rights")
      .insert({
        user_id: userId,
        right_code: rightCode,
        jurisdiction: data.jurisdiction,
        framework: data.framework,
        right_name: data.right_name,
        category: data.category,
        statutory_provision: data.statutory_provision,
        exact_statutory_evidence: data.exact_statutory_evidence,
        document_id: data.document_id ?? null,
        section_id: data.section_id ?? null,
        evidence_status: data.section_id ? "Verified" : "Partially Supported",
        non_waivable: true,
        safeguard_rule: data.safeguard_rule,
        is_demo: false,
      })
      .select("*")
      .single();
    if (error) throw new Error(`Failed to add mandatory right: ${error.message}`);
    return created;
  });

export const globalSearchFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ query: z.string().trim().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const q = data.query;
    const [sectionsRes, analysesRes, conflictsRes, rightsRes] = await Promise.all([
      supabase.rpc("search_corpus_sections", { p_query: q, p_limit: 8 }),
      supabase.from("analyses").select("id, title, risk_level, status, created_at").ilike("title", `%${q}%`).limit(6),
      supabase
        .from("conflicts")
        .select("id, conflict_code, title, severity, conflict_type, analysis_id")
        .or(`title.ilike.%${q}%,provision_a.ilike.%${q}%,provision_b.ilike.%${q}%`)
        .limit(6),
      supabase
        .from("mandatory_rights")
        .select("id, right_code, right_name, jurisdiction, statutory_provision")
        .or(`right_name.ilike.%${q}%,statutory_provision.ilike.%${q}%`)
        .limit(6),
    ]);

    return {
      sections: sectionsRes.data ?? [],
      analyses: analysesRes.data ?? [],
      conflicts: conflictsRes.data ?? [],
      rights: rightsRes.data ?? [],
    };
  });

export async function seedDemoCorpusForUser(
  supabase: Parameters<Parameters<typeof requireSupabaseAuth.server>[0]>[0] extends never
    ? never
    : Awaited<ReturnType<typeof getSupabaseClientType>>,
  userId: string,
): Promise<{ documentsCreated: number; sectionsCreated: number }> {
  // Check if demo documents already exist for this user
  const { data: existingDemo } = await supabase
    .from("corpus_documents")
    .select("id")
    .eq("is_demo", true)
    .limit(1);

  if (existingDemo && existingDemo.length > 0) {
    return { documentsCreated: 0, sectionsCreated: 0 };
  }

  let docsCreated = 0;
  let secsCreated = 0;

  for (const seed of DEMO_CORPUS_DOCUMENTS) {
    const parsedSections = parseDocumentSections(seed.raw_text);
    const { data: doc, error } = await supabase
      .from("corpus_documents")
      .insert({
        user_id: userId,
        title: seed.title,
        jurisdiction: seed.jurisdiction,
        framework: seed.framework,
        source: seed.source,
        version: seed.version,
        effective_date: seed.effective_date,
        publication_date: seed.publication_date,
        file_format: "TXT",
        raw_text: seed.raw_text,
        processing_status: "indexed",
        is_demo: true,
        section_count: parsedSections.length,
      })
      .select("*")
      .single();

    if (error || !doc) continue;
    docsCreated += 1;

    const { data: insertedSections } = await supabase
      .from("corpus_sections")
      .insert(
        parsedSections.map((s) => ({
          document_id: doc.id,
          user_id: userId,
          section_identifier: s.section_identifier,
          heading: s.heading,
          exact_text: s.exact_text,
          normalized_text: s.normalized_text,
          page_number: s.page_number,
          char_start: s.char_start,
          char_end: s.char_end,
        })),
      )
      .select("id, document_id, section_identifier, exact_text");

    secsCreated += insertedSections?.length ?? 0;

    const rights = detectMandatoryRightsFromCorpus(
      (insertedSections ?? []).map((s) => ({
        section_id: s.id,
        document_id: s.document_id,
        jurisdiction: doc.jurisdiction,
        framework: doc.framework,
        section_identifier: s.section_identifier,
        exact_text: s.exact_text,
      })),
    );
    if (rights.length > 0) {
      await supabase.from("mandatory_rights").insert(
        rights.map((r) => ({
          user_id: userId,
          right_code: r.right_code,
          jurisdiction: r.jurisdiction,
          framework: r.framework,
          right_name: r.right_name,
          category: r.category,
          statutory_provision: r.statutory_provision,
          exact_statutory_evidence: r.exact_statutory_evidence,
          document_id: r.document_id,
          section_id: r.section_id,
          evidence_status: "Verified",
          non_waivable: true,
          safeguard_rule: r.safeguard_rule,
          is_demo: true,
        })),
      );
    }
  }

  return { documentsCreated: docsCreated, sectionsCreated: secsCreated };
}

// Internal helper only for strict Supabase client inference without leaking server imports
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
async function getSupabaseClientType(): Promise<SupabaseClient<Database>> {
  throw new Error("Type helper only");
}
export type LexForgeJson = Json;