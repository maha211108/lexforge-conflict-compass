-- 1. Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  job_role TEXT NOT NULL DEFAULT 'Compliance Engineer',
  ai_mode TEXT NOT NULL DEFAULT 'live',
  strict_citation_mode BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated USING ((select auth.uid()) = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Users can delete own profile" ON public.profiles
  FOR DELETE TO authenticated USING ((select auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email, ''), '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Corpus Documents
CREATE TABLE public.corpus_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  framework TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  version TEXT NOT NULL DEFAULT '1.0',
  effective_date DATE,
  publication_date DATE,
  file_format TEXT NOT NULL DEFAULT 'TXT',
  storage_path TEXT,
  raw_text TEXT NOT NULL,
  processing_status TEXT NOT NULL DEFAULT 'indexed',
  processing_error TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  is_simulated_amendment BOOLEAN NOT NULL DEFAULT false,
  parent_document_id UUID REFERENCES public.corpus_documents(id) ON DELETE SET NULL,
  section_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX corpus_documents_user_created_idx ON public.corpus_documents (user_id, created_at DESC);
CREATE INDEX corpus_documents_parent_idx ON public.corpus_documents (parent_document_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.corpus_documents TO authenticated;
GRANT ALL ON public.corpus_documents TO service_role;
ALTER TABLE public.corpus_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own corpus_documents" ON public.corpus_documents
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own corpus_documents" ON public.corpus_documents
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own corpus_documents" ON public.corpus_documents
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own corpus_documents" ON public.corpus_documents
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 3. Corpus Sections with PostgreSQL Full-Text Search
CREATE TABLE public.corpus_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.corpus_documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  section_identifier TEXT NOT NULL,
  heading TEXT NOT NULL DEFAULT '',
  exact_text TEXT NOT NULL,
  normalized_text TEXT NOT NULL,
  page_number INTEGER,
  char_start INTEGER NOT NULL DEFAULT 0,
  char_end INTEGER NOT NULL DEFAULT 0,
  search_vector TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(section_identifier, '') || ' ' || coalesce(heading, '') || ' ' || coalesce(normalized_text, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX corpus_sections_doc_idx ON public.corpus_sections (document_id);
CREATE INDEX corpus_sections_user_idx ON public.corpus_sections (user_id, created_at DESC);
CREATE INDEX corpus_sections_fts_idx ON public.corpus_sections USING GIN (search_vector);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.corpus_sections TO authenticated;
GRANT ALL ON public.corpus_sections TO service_role;
ALTER TABLE public.corpus_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own corpus_sections" ON public.corpus_sections
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own corpus_sections" ON public.corpus_sections
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own corpus_sections" ON public.corpus_sections
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own corpus_sections" ON public.corpus_sections
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- Full-text search helper RPC (SECURITY INVOKER enforces caller RLS)
CREATE OR REPLACE FUNCTION public.search_corpus_sections(
  p_query TEXT,
  p_jurisdictions TEXT[] DEFAULT NULL,
  p_frameworks TEXT[] DEFAULT NULL,
  p_include_simulated BOOLEAN DEFAULT false,
  p_limit INTEGER DEFAULT 30
)
RETURNS TABLE (
  section_id UUID,
  document_id UUID,
  document_title TEXT,
  jurisdiction TEXT,
  framework TEXT,
  document_version TEXT,
  source TEXT,
  is_demo BOOLEAN,
  is_simulated_amendment BOOLEAN,
  section_identifier TEXT,
  heading TEXT,
  exact_text TEXT,
  page_number INTEGER,
  rank REAL
)
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    s.id AS section_id,
    d.id AS document_id,
    d.title AS document_title,
    d.jurisdiction,
    d.framework,
    d.version AS document_version,
    d.source,
    d.is_demo,
    d.is_simulated_amendment,
    s.section_identifier,
    s.heading,
    s.exact_text,
    s.page_number,
    CASE
      WHEN length(trim(coalesce(p_query, ''))) = 0 THEN 1.0::real
      ELSE ts_rank(s.search_vector, websearch_to_tsquery('english', p_query))
    END AS rank
  FROM public.corpus_sections s
  JOIN public.corpus_documents d ON d.id = s.document_id
  WHERE (p_include_simulated OR d.is_simulated_amendment = false)
    AND (p_jurisdictions IS NULL OR cardinality(p_jurisdictions) = 0 OR d.jurisdiction = ANY(p_jurisdictions))
    AND (p_frameworks IS NULL OR cardinality(p_frameworks) = 0 OR d.framework = ANY(p_frameworks))
    AND (
      length(trim(coalesce(p_query, ''))) = 0
      OR s.search_vector @@ websearch_to_tsquery('english', p_query)
      OR s.exact_text ILIKE '%' || p_query || '%'
      OR s.section_identifier ILIKE '%' || p_query || '%'
    )
  ORDER BY rank DESC, d.created_at DESC
  LIMIT LEAST(GREATEST(coalesce(p_limit, 30), 1), 100);
$$;
REVOKE EXECUTE ON FUNCTION public.search_corpus_sections(TEXT, TEXT[], TEXT[], BOOLEAN, INTEGER) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.search_corpus_sections(TEXT, TEXT[], TEXT[], BOOLEAN, INTEGER) TO authenticated, service_role;

-- 4. Products
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  industry TEXT NOT NULL,
  business_purpose TEXT NOT NULL,
  category TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX products_user_created_idx ON public.products (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own products" ON public.products
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own products" ON public.products
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own products" ON public.products
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own products" ON public.products
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 5. Product Features
CREATE TABLE public.product_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  feature_name TEXT NOT NULL,
  detailed_description TEXT NOT NULL,
  data_collected TEXT[] NOT NULL DEFAULT '{}',
  data_processed TEXT[] NOT NULL DEFAULT '{}',
  data_stored TEXT[] NOT NULL DEFAULT '{}',
  data_sharing TEXT NOT NULL DEFAULT '',
  storage_locations TEXT[] NOT NULL DEFAULT '{}',
  processing_locations TEXT[] NOT NULL DEFAULT '{}',
  cross_border_transfers TEXT NOT NULL DEFAULT '',
  third_party_integrations TEXT[] NOT NULL DEFAULT '{}',
  user_categories TEXT[] NOT NULL DEFAULT '{}',
  data_subjects TEXT[] NOT NULL DEFAULT '{}',
  business_operations TEXT NOT NULL DEFAULT '',
  retention_requirements TEXT NOT NULL DEFAULT '',
  technical_requirements TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX product_features_product_idx ON public.product_features (product_id);
CREATE INDEX product_features_user_idx ON public.product_features (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_features TO authenticated;
GRANT ALL ON public.product_features TO service_role;
ALTER TABLE public.product_features ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own product_features" ON public.product_features
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own product_features" ON public.product_features
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own product_features" ON public.product_features
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own product_features" ON public.product_features
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 6. Analyses
CREATE TABLE public.analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  feature_id UUID NOT NULL REFERENCES public.product_features(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  parent_analysis_id UUID REFERENCES public.analyses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  jurisdictions TEXT[] NOT NULL DEFAULT '{}',
  selected_frameworks TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  execution_mode TEXT NOT NULL DEFAULT 'live_ai',
  model_used TEXT,
  readiness_score INTEGER NOT NULL DEFAULT 0,
  risk_level TEXT NOT NULL DEFAULT 'Pending',
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX analyses_user_created_idx ON public.analyses (user_id, created_at DESC);
CREATE INDEX analyses_product_idx ON public.analyses (product_id);
CREATE INDEX analyses_feature_idx ON public.analyses (feature_id);
CREATE INDEX analyses_parent_idx ON public.analyses (parent_analysis_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.analyses TO authenticated;
GRANT ALL ON public.analyses TO service_role;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own analyses" ON public.analyses
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own analyses" ON public.analyses
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own analyses" ON public.analyses
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own analyses" ON public.analyses
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 7. Agent Executions
CREATE TABLE public.agent_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  agent_number INTEGER NOT NULL,
  agent_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  input_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  evidence_references UUID[] NOT NULL DEFAULT '{}',
  errors TEXT[] NOT NULL DEFAULT '{}',
  verification_status TEXT NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX agent_executions_analysis_idx ON public.agent_executions (analysis_id, agent_number);
CREATE INDEX agent_executions_user_idx ON public.agent_executions (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agent_executions TO authenticated;
GRANT ALL ON public.agent_executions TO service_role;
ALTER TABLE public.agent_executions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own agent_executions" ON public.agent_executions
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own agent_executions" ON public.agent_executions
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own agent_executions" ON public.agent_executions
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own agent_executions" ON public.agent_executions
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 8. Evidence Records
CREATE TABLE public.evidence_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  document_id UUID REFERENCES public.corpus_documents(id) ON DELETE SET NULL,
  section_id UUID REFERENCES public.corpus_sections(id) ON DELETE SET NULL,
  document_title TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  framework TEXT NOT NULL,
  section_identifier TEXT NOT NULL,
  page_number INTEGER,
  document_version TEXT NOT NULL DEFAULT '1.0',
  quoted_text TEXT NOT NULL,
  claim TEXT NOT NULL,
  interpretation TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'Insufficient Corpus',
  verification_notes TEXT NOT NULL DEFAULT '',
  exact_match BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX evidence_records_analysis_idx ON public.evidence_records (analysis_id);
CREATE INDEX evidence_records_doc_idx ON public.evidence_records (document_id);
CREATE INDEX evidence_records_section_idx ON public.evidence_records (section_id);
CREATE INDEX evidence_records_user_idx ON public.evidence_records (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.evidence_records TO authenticated;
GRANT ALL ON public.evidence_records TO service_role;
ALTER TABLE public.evidence_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own evidence_records" ON public.evidence_records
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own evidence_records" ON public.evidence_records
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own evidence_records" ON public.evidence_records
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own evidence_records" ON public.evidence_records
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 9. Conflicts
CREATE TABLE public.conflicts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conflict_code TEXT NOT NULL,
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  jurisdiction_a TEXT NOT NULL,
  jurisdiction_b TEXT NOT NULL,
  framework_a TEXT NOT NULL,
  framework_b TEXT NOT NULL,
  provision_a TEXT NOT NULL,
  provision_b TEXT NOT NULL,
  exact_quotation_a TEXT NOT NULL,
  exact_quotation_b TEXT NOT NULL,
  evidence_id_a UUID REFERENCES public.evidence_records(id) ON DELETE SET NULL,
  evidence_id_b UUID REFERENCES public.evidence_records(id) ON DELETE SET NULL,
  obligation_a TEXT NOT NULL,
  obligation_b TEXT NOT NULL,
  conflict_explanation TEXT NOT NULL,
  applicability_assumptions TEXT NOT NULL DEFAULT '',
  exceptions TEXT NOT NULL DEFAULT '',
  simultaneous_compliance_assessment TEXT NOT NULL DEFAULT '',
  conflict_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  evidence_status TEXT NOT NULL,
  proposed_technical_workaround TEXT NOT NULL DEFAULT '',
  remaining_uncertainty TEXT NOT NULL DEFAULT '',
  human_review_requirement TEXT NOT NULL DEFAULT 'Qualified legal counsel review required prior to implementation.',
  resolution_status TEXT NOT NULL DEFAULT 'Unresolved',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX conflicts_analysis_idx ON public.conflicts (analysis_id);
CREATE INDEX conflicts_user_idx ON public.conflicts (user_id, created_at DESC);
CREATE INDEX conflicts_ev_a_idx ON public.conflicts (evidence_id_a);
CREATE INDEX conflicts_ev_b_idx ON public.conflicts (evidence_id_b);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conflicts TO authenticated;
GRANT ALL ON public.conflicts TO service_role;
ALTER TABLE public.conflicts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own conflicts" ON public.conflicts
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own conflicts" ON public.conflicts
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own conflicts" ON public.conflicts
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own conflicts" ON public.conflicts
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 10. Architectures
CREATE TABLE public.architectures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
  edges JSONB NOT NULL DEFAULT '[]'::jsonb,
  mandatory_rights_preserved BOOLEAN NOT NULL DEFAULT true,
  limitations_notice TEXT NOT NULL DEFAULT 'Technical architecture controls mitigate operational compliance risk but do not independently guarantee legal compliance.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX architectures_analysis_idx ON public.architectures (analysis_id, version_number DESC);
CREATE INDEX architectures_user_idx ON public.architectures (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.architectures TO authenticated;
GRANT ALL ON public.architectures TO service_role;
ALTER TABLE public.architectures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own architectures" ON public.architectures
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own architectures" ON public.architectures
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own architectures" ON public.architectures
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own architectures" ON public.architectures
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 11. Policies
CREATE TABLE public.policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  mandatory_rights_check JSONB NOT NULL DEFAULT '{}'::jsonb,
  unresolved_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX policies_analysis_idx ON public.policies (analysis_id, version_number DESC);
CREATE INDEX policies_user_idx ON public.policies (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.policies TO authenticated;
GRANT ALL ON public.policies TO service_role;
ALTER TABLE public.policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own policies" ON public.policies
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own policies" ON public.policies
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own policies" ON public.policies
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own policies" ON public.policies
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 12. Simulated Amendments
CREATE TABLE public.simulated_amendments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  original_document_id UUID NOT NULL REFERENCES public.corpus_documents(id) ON DELETE CASCADE,
  simulated_document_id UUID REFERENCES public.corpus_documents(id) ON DELETE SET NULL,
  original_section_id UUID REFERENCES public.corpus_sections(id) ON DELETE SET NULL,
  section_identifier TEXT NOT NULL,
  amendment_description TEXT NOT NULL,
  original_wording TEXT NOT NULL,
  replacement_wording TEXT NOT NULL,
  effective_date DATE NOT NULL,
  affected_analysis_ids UUID[] NOT NULL DEFAULT '{}',
  new_analysis_version_ids UUID[] NOT NULL DEFAULT '{}',
  impact_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX simulated_amendments_user_idx ON public.simulated_amendments (user_id, created_at DESC);
CREATE INDEX simulated_amendments_orig_doc_idx ON public.simulated_amendments (original_document_id);
CREATE INDEX simulated_amendments_sim_doc_idx ON public.simulated_amendments (simulated_document_id);
CREATE INDEX simulated_amendments_section_idx ON public.simulated_amendments (original_section_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.simulated_amendments TO authenticated;
GRANT ALL ON public.simulated_amendments TO service_role;
ALTER TABLE public.simulated_amendments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own simulated_amendments" ON public.simulated_amendments
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own simulated_amendments" ON public.simulated_amendments
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own simulated_amendments" ON public.simulated_amendments
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own simulated_amendments" ON public.simulated_amendments
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 13. Mandatory Rights Registry
CREATE TABLE public.mandatory_rights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  right_code TEXT NOT NULL,
  user_id UUID NOT NULL,
  jurisdiction TEXT NOT NULL,
  framework TEXT NOT NULL,
  right_name TEXT NOT NULL,
  category TEXT NOT NULL,
  statutory_provision TEXT NOT NULL,
  exact_statutory_evidence TEXT NOT NULL,
  document_id UUID REFERENCES public.corpus_documents(id) ON DELETE SET NULL,
  section_id UUID REFERENCES public.corpus_sections(id) ON DELETE SET NULL,
  evidence_status TEXT NOT NULL DEFAULT 'Verified',
  non_waivable BOOLEAN NOT NULL DEFAULT true,
  safeguard_rule TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX mandatory_rights_user_idx ON public.mandatory_rights (user_id, created_at DESC);
CREATE INDEX mandatory_rights_doc_idx ON public.mandatory_rights (document_id);
CREATE INDEX mandatory_rights_section_idx ON public.mandatory_rights (section_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mandatory_rights TO authenticated;
GRANT ALL ON public.mandatory_rights TO service_role;
ALTER TABLE public.mandatory_rights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own mandatory_rights" ON public.mandatory_rights
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own mandatory_rights" ON public.mandatory_rights
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own mandatory_rights" ON public.mandatory_rights
  FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own mandatory_rights" ON public.mandatory_rights
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 14. Private Storage Policies for corpus-documents bucket
CREATE POLICY "Users read own corpus files" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'corpus-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "Users upload own corpus files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'corpus-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "Users update own corpus files" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'corpus-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE POLICY "Users delete own corpus files" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'corpus-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);
