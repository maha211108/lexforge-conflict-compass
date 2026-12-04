export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      agent_executions: {
        Row: {
          agent_name: string
          agent_number: number
          analysis_id: string
          completed_at: string | null
          created_at: string
          errors: string[]
          evidence_references: string[]
          id: string
          input_payload: NonNullable<Json>
          output_payload: NonNullable<Json>
          started_at: string | null
          status: string
          user_id: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          agent_name: string
          agent_number: number
          analysis_id: string
          completed_at?: string | null
          created_at?: string
          errors?: string[]
          evidence_references?: string[]
          id?: string
          input_payload?: NonNullable<Json>
          output_payload?: NonNullable<Json>
          started_at?: string | null
          status?: string
          user_id: string
          verification_status?: string
        }
        Update: {
          agent_name?: string
          agent_number?: number
          analysis_id?: string
          completed_at?: string | null
          created_at?: string
          errors?: string[]
          evidence_references?: string[]
          id?: string
          input_payload?: NonNullable<Json>
          output_payload?: NonNullable<Json>
          started_at?: string | null
          status?: string
          user_id?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_executions_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      analyses: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          execution_mode: string
          feature_id: string
          id: string
          is_demo: boolean
          jurisdictions: string[]
          model_used: string | null
          parent_analysis_id: string | null
          product_id: string
          readiness_score: number
          risk_level: string
          selected_frameworks: string[]
          started_at: string
          status: string
          summary: NonNullable<Json>
          title: string
          user_id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          execution_mode?: string
          feature_id: string
          id?: string
          is_demo?: boolean
          jurisdictions?: string[]
          model_used?: string | null
          parent_analysis_id?: string | null
          product_id: string
          readiness_score?: number
          risk_level?: string
          selected_frameworks?: string[]
          started_at?: string
          status?: string
          summary?: NonNullable<Json>
          title: string
          user_id: string
          version_number?: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          execution_mode?: string
          feature_id?: string
          id?: string
          is_demo?: boolean
          jurisdictions?: string[]
          model_used?: string | null
          parent_analysis_id?: string | null
          product_id?: string
          readiness_score?: number
          risk_level?: string
          selected_frameworks?: string[]
          started_at?: string
          status?: string
          summary?: NonNullable<Json>
          title?: string
          user_id?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "analyses_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "product_features"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analyses_parent_analysis_id_fkey"
            columns: ["parent_analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analyses_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      architectures: {
        Row: {
          analysis_id: string
          created_at: string
          edges: NonNullable<Json>
          id: string
          limitations_notice: string
          mandatory_rights_preserved: boolean
          nodes: NonNullable<Json>
          title: string
          user_id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          created_at?: string
          edges?: NonNullable<Json>
          id?: string
          limitations_notice?: string
          mandatory_rights_preserved?: boolean
          nodes?: NonNullable<Json>
          title: string
          user_id: string
          version_number?: number
        }
        Update: {
          analysis_id?: string
          created_at?: string
          edges?: NonNullable<Json>
          id?: string
          limitations_notice?: string
          mandatory_rights_preserved?: boolean
          nodes?: NonNullable<Json>
          title?: string
          user_id?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "architectures_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      conflicts: {
        Row: {
          analysis_id: string
          applicability_assumptions: string
          conflict_code: string
          conflict_explanation: string
          conflict_type: string
          created_at: string
          evidence_id_a: string | null
          evidence_id_b: string | null
          evidence_status: string
          exact_quotation_a: string
          exact_quotation_b: string
          exceptions: string
          framework_a: string
          framework_b: string
          human_review_requirement: string
          id: string
          jurisdiction_a: string
          jurisdiction_b: string
          obligation_a: string
          obligation_b: string
          proposed_technical_workaround: string
          provision_a: string
          provision_b: string
          remaining_uncertainty: string
          resolution_status: string
          severity: string
          simultaneous_compliance_assessment: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          applicability_assumptions?: string
          conflict_code: string
          conflict_explanation: string
          conflict_type: string
          created_at?: string
          evidence_id_a?: string | null
          evidence_id_b?: string | null
          evidence_status: string
          exact_quotation_a: string
          exact_quotation_b: string
          exceptions?: string
          framework_a: string
          framework_b: string
          human_review_requirement?: string
          id?: string
          jurisdiction_a: string
          jurisdiction_b: string
          obligation_a: string
          obligation_b: string
          proposed_technical_workaround?: string
          provision_a: string
          provision_b: string
          remaining_uncertainty?: string
          resolution_status?: string
          severity: string
          simultaneous_compliance_assessment?: string
          title: string
          user_id: string
        }
        Update: {
          analysis_id?: string
          applicability_assumptions?: string
          conflict_code?: string
          conflict_explanation?: string
          conflict_type?: string
          created_at?: string
          evidence_id_a?: string | null
          evidence_id_b?: string | null
          evidence_status?: string
          exact_quotation_a?: string
          exact_quotation_b?: string
          exceptions?: string
          framework_a?: string
          framework_b?: string
          human_review_requirement?: string
          id?: string
          jurisdiction_a?: string
          jurisdiction_b?: string
          obligation_a?: string
          obligation_b?: string
          proposed_technical_workaround?: string
          provision_a?: string
          provision_b?: string
          remaining_uncertainty?: string
          resolution_status?: string
          severity?: string
          simultaneous_compliance_assessment?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conflicts_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conflicts_evidence_id_a_fkey"
            columns: ["evidence_id_a"]
            isOneToOne: false
            referencedRelation: "evidence_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conflicts_evidence_id_b_fkey"
            columns: ["evidence_id_b"]
            isOneToOne: false
            referencedRelation: "evidence_records"
            referencedColumns: ["id"]
          },
        ]
      }
      corpus_documents: {
        Row: {
          created_at: string
          effective_date: string | null
          file_format: string
          framework: string
          id: string
          is_demo: boolean
          is_simulated_amendment: boolean
          jurisdiction: string
          parent_document_id: string | null
          processing_error: string | null
          processing_status: string
          publication_date: string | null
          raw_text: string
          section_count: number
          source: string
          storage_path: string | null
          title: string
          updated_at: string
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_date?: string | null
          file_format?: string
          framework: string
          id?: string
          is_demo?: boolean
          is_simulated_amendment?: boolean
          jurisdiction: string
          parent_document_id?: string | null
          processing_error?: string | null
          processing_status?: string
          publication_date?: string | null
          raw_text: string
          section_count?: number
          source?: string
          storage_path?: string | null
          title: string
          updated_at?: string
          user_id: string
          version?: string
        }
        Update: {
          created_at?: string
          effective_date?: string | null
          file_format?: string
          framework?: string
          id?: string
          is_demo?: boolean
          is_simulated_amendment?: boolean
          jurisdiction?: string
          parent_document_id?: string | null
          processing_error?: string | null
          processing_status?: string
          publication_date?: string | null
          raw_text?: string
          section_count?: number
          source?: string
          storage_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "corpus_documents_parent_document_id_fkey"
            columns: ["parent_document_id"]
            isOneToOne: false
            referencedRelation: "corpus_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      corpus_sections: {
        Row: {
          char_end: number
          char_start: number
          created_at: string
          document_id: string
          exact_text: string
          heading: string
          id: string
          normalized_text: string
          page_number: number | null
          search_vector: unknown
          section_identifier: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          char_end?: number
          char_start?: number
          created_at?: string
          document_id: string
          exact_text: string
          heading?: string
          id?: string
          normalized_text: string
          page_number?: number | null
          search_vector?: never
          section_identifier: string
          user_id: string
        }
        Update: {
          char_end?: number
          char_start?: number
          created_at?: string
          document_id?: string
          exact_text?: string
          heading?: string
          id?: string
          normalized_text?: string
          page_number?: number | null
          search_vector?: never
          section_identifier?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corpus_sections_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "corpus_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      evidence_records: {
        Row: {
          analysis_id: string
          claim: string
          created_at: string
          document_id: string | null
          document_title: string
          document_version: string
          exact_match: boolean
          framework: string
          id: string
          interpretation: string
          jurisdiction: string
          page_number: number | null
          quoted_text: string
          section_id: string | null
          section_identifier: string
          user_id: string
          verification_notes: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          claim: string
          created_at?: string
          document_id?: string | null
          document_title: string
          document_version?: string
          exact_match?: boolean
          framework: string
          id?: string
          interpretation?: string
          jurisdiction: string
          page_number?: number | null
          quoted_text: string
          section_id?: string | null
          section_identifier: string
          user_id: string
          verification_notes?: string
          verification_status?: string
        }
        Update: {
          analysis_id?: string
          claim?: string
          created_at?: string
          document_id?: string | null
          document_title?: string
          document_version?: string
          exact_match?: boolean
          framework?: string
          id?: string
          interpretation?: string
          jurisdiction?: string
          page_number?: number | null
          quoted_text?: string
          section_id?: string | null
          section_identifier?: string
          user_id?: string
          verification_notes?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_records_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_records_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "corpus_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_records_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "corpus_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      mandatory_rights: {
        Row: {
          category: string
          created_at: string
          document_id: string | null
          evidence_status: string
          exact_statutory_evidence: string
          framework: string
          id: string
          is_demo: boolean
          jurisdiction: string
          non_waivable: boolean
          right_code: string
          right_name: string
          safeguard_rule: string
          section_id: string | null
          statutory_provision: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          document_id?: string | null
          evidence_status?: string
          exact_statutory_evidence: string
          framework: string
          id?: string
          is_demo?: boolean
          jurisdiction: string
          non_waivable?: boolean
          right_code: string
          right_name: string
          safeguard_rule: string
          section_id?: string | null
          statutory_provision: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          document_id?: string | null
          evidence_status?: string
          exact_statutory_evidence?: string
          framework?: string
          id?: string
          is_demo?: boolean
          jurisdiction?: string
          non_waivable?: boolean
          right_code?: string
          right_name?: string
          safeguard_rule?: string
          section_id?: string | null
          statutory_provision?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mandatory_rights_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "corpus_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mandatory_rights_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "corpus_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      policies: {
        Row: {
          analysis_id: string
          created_at: string
          id: string
          mandatory_rights_check: NonNullable<Json>
          sections: NonNullable<Json>
          title: string
          unresolved_count: number
          user_id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          analysis_id: string
          created_at?: string
          id?: string
          mandatory_rights_check?: NonNullable<Json>
          sections?: NonNullable<Json>
          title: string
          unresolved_count?: number
          user_id: string
          version_number?: number
        }
        Update: {
          analysis_id?: string
          created_at?: string
          id?: string
          mandatory_rights_check?: NonNullable<Json>
          sections?: NonNullable<Json>
          title?: string
          unresolved_count?: number
          user_id?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "policies_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      product_features: {
        Row: {
          business_operations: string
          created_at: string
          cross_border_transfers: string
          data_collected: string[]
          data_processed: string[]
          data_sharing: string
          data_stored: string[]
          data_subjects: string[]
          detailed_description: string
          feature_name: string
          id: string
          processing_locations: string[]
          product_id: string
          retention_requirements: string
          storage_locations: string[]
          technical_requirements: string
          third_party_integrations: string[]
          user_categories: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_operations?: string
          created_at?: string
          cross_border_transfers?: string
          data_collected?: string[]
          data_processed?: string[]
          data_sharing?: string
          data_stored?: string[]
          data_subjects?: string[]
          detailed_description: string
          feature_name: string
          id?: string
          processing_locations?: string[]
          product_id: string
          retention_requirements?: string
          storage_locations?: string[]
          technical_requirements?: string
          third_party_integrations?: string[]
          user_categories?: string[]
          user_id: string
        }
        Update: {
          business_operations?: string
          created_at?: string
          cross_border_transfers?: string
          data_collected?: string[]
          data_processed?: string[]
          data_sharing?: string
          data_stored?: string[]
          data_subjects?: string[]
          detailed_description?: string
          feature_name?: string
          id?: string
          processing_locations?: string[]
          product_id?: string
          retention_requirements?: string
          storage_locations?: string[]
          technical_requirements?: string
          third_party_integrations?: string[]
          user_categories?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_features_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          business_purpose: string
          category: string
          created_at: string
          description: string
          id: string
          industry: string
          is_demo: boolean
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_purpose: string
          category: string
          created_at?: string
          description: string
          id?: string
          industry: string
          is_demo?: boolean
          name: string
          user_id: string
        }
        Update: {
          business_purpose?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          industry?: string
          is_demo?: boolean
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          ai_mode: string
          created_at: string
          display_name: string
          email: string | null
          id: string
          job_role: string
          organization: string
          strict_citation_mode: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_mode?: string
          created_at?: string
          display_name?: string
          email?: string | null
          id: string
          job_role?: string
          organization?: string
          strict_citation_mode?: boolean
          updated_at?: string
        }
        Update: {
          ai_mode?: string
          created_at?: string
          display_name?: string
          email?: string | null
          id?: string
          job_role?: string
          organization?: string
          strict_citation_mode?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      simulated_amendments: {
        Row: {
          affected_analysis_ids: string[]
          amendment_description: string
          created_at: string
          effective_date: string
          id: string
          impact_summary: NonNullable<Json>
          new_analysis_version_ids: string[]
          original_document_id: string
          original_section_id: string | null
          original_wording: string
          replacement_wording: string
          section_identifier: string
          simulated_document_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          affected_analysis_ids?: string[]
          amendment_description: string
          created_at?: string
          effective_date: string
          id?: string
          impact_summary?: NonNullable<Json>
          new_analysis_version_ids?: string[]
          original_document_id: string
          original_section_id?: string | null
          original_wording: string
          replacement_wording: string
          section_identifier: string
          simulated_document_id?: string | null
          user_id: string
        }
        Update: {
          affected_analysis_ids?: string[]
          amendment_description?: string
          created_at?: string
          effective_date?: string
          id?: string
          impact_summary?: NonNullable<Json>
          new_analysis_version_ids?: string[]
          original_document_id?: string
          original_section_id?: string | null
          original_wording?: string
          replacement_wording?: string
          section_identifier?: string
          simulated_document_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulated_amendments_original_document_id_fkey"
            columns: ["original_document_id"]
            isOneToOne: false
            referencedRelation: "corpus_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulated_amendments_original_section_id_fkey"
            columns: ["original_section_id"]
            isOneToOne: false
            referencedRelation: "corpus_sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulated_amendments_simulated_document_id_fkey"
            columns: ["simulated_document_id"]
            isOneToOne: false
            referencedRelation: "corpus_documents"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      search_corpus_sections: {
        Args: {
          p_frameworks?: string[]
          p_include_simulated?: boolean
          p_jurisdictions?: string[]
          p_limit?: number
          p_query: string
        }
        Returns: {
          document_id: string
          document_title: string
          document_version: string
          exact_text: string
          framework: string
          heading: string
          is_demo: boolean
          is_simulated_amendment: boolean
          jurisdiction: string
          page_number: number
          rank: number
          section_id: string
          section_identifier: string
          source: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
