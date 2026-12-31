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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      activity_history: {
        Row: {
          activity_id: string
          completed_at: string | null
          id: string
          reflection: string | null
          started_at: string
          status: Database["public"]["Enums"]["activity_status"]
          times_completed: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          completed_at?: string | null
          id?: string
          reflection?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["activity_status"]
          times_completed?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_id?: string
          completed_at?: string | null
          id?: string
          reflection?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["activity_status"]
          times_completed?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_history_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "development_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_roles: {
        Row: {
          created_at: string
          granted_by: string | null
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: []
      }
      answer_evaluations: {
        Row: {
          answer_id: string
          completed_at: string | null
          created_at: string
          error_code: string | null
          error_message: string | null
          estimated_cost_usd: number | null
          evaluation_version_id: number | null
          id: string
          input_tokens: number | null
          is_current: boolean
          latency_ms: number | null
          model: string | null
          output_tokens: number | null
          prompt_version: string
          provider: string | null
          result: Json | null
          rubric_version: string
          run_number: number
          started_at: string | null
          status: Database["public"]["Enums"]["evaluation_status"]
          triggered_by: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer_id: string
          completed_at?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          estimated_cost_usd?: number | null
          evaluation_version_id?: number | null
          id?: string
          input_tokens?: number | null
          is_current?: boolean
          latency_ms?: number | null
          model?: string | null
          output_tokens?: number | null
          prompt_version: string
          provider?: string | null
          result?: Json | null
          rubric_version: string
          run_number?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["evaluation_status"]
          triggered_by?: string
          user_id: string
        }
        Update: {
          answer_id?: string
          completed_at?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          estimated_cost_usd?: number | null
          evaluation_version_id?: number | null
          id?: string
          input_tokens?: number | null
          is_current?: boolean
          latency_ms?: number | null
          model?: string | null
          output_tokens?: number | null
          prompt_version?: string
          provider?: string | null
          result?: Json | null
          rubric_version?: string
          run_number?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["evaluation_status"]
          triggered_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answer_evaluations_answer_user_fkey"
            columns: ["answer_id", "user_id"]
            isOneToOne: false
            referencedRelation: "answers"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "answer_evaluations_evaluation_version_id_fkey"
            columns: ["evaluation_version_id"]
            isOneToOne: false
            referencedRelation: "evaluation_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      answers: {
        Row: {
          assessment_question_id: string
          attempt_id: string
          created_at: string
          draft_text: string
          draft_updated_at: string | null
          id: string
          submitted_at: string | null
          submitted_text: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assessment_question_id: string
          attempt_id: string
          created_at?: string
          draft_text?: string
          draft_updated_at?: string | null
          id?: string
          submitted_at?: string | null
          submitted_text?: string | null
          user_id: string
        }
        Update: {
          assessment_question_id?: string
          attempt_id?: string
          created_at?: string
          draft_text?: string
          draft_updated_at?: string | null
          id?: string
          submitted_at?: string | null
          submitted_text?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answers_assessment_question_id_fkey"
            columns: ["assessment_question_id"]
            isOneToOne: true
            referencedRelation: "assessment_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "assessment_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_attempts: {
        Row: {
          created_at: string
          evaluated_at: string | null
          framework_version: string
          id: string
          last_activity_at: string
          status: Database["public"]["Enums"]["attempt_status"]
          submitted_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evaluated_at?: string | null
          framework_version: string
          id?: string
          last_activity_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          submitted_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          evaluated_at?: string | null
          framework_version?: string
          id?: string
          last_activity_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          submitted_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      assessment_questions: {
        Row: {
          attempt_id: string
          created_at: string
          difficulty: Database["public"]["Enums"]["difficulty_level"]
          dimension_id: number
          dimension_name: string
          dimension_revision: number
          dimension_slug: string
          generated_question_id: string | null
          id: string
          position: number
          question_text: string
          subskill_slug: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          difficulty: Database["public"]["Enums"]["difficulty_level"]
          dimension_id: number
          dimension_name: string
          dimension_revision: number
          dimension_slug: string
          generated_question_id?: string | null
          id?: string
          position: number
          question_text: string
          subskill_slug?: string | null
          user_id: string
        }
        Update: {
          attempt_id?: string
          created_at?: string
          difficulty?: Database["public"]["Enums"]["difficulty_level"]
          dimension_id?: number
          dimension_name?: string
          dimension_revision?: number
          dimension_slug?: string
          generated_question_id?: string | null
          id?: string
          position?: number
          question_text?: string
          subskill_slug?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_questions_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "assessment_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_questions_dimension_id_fkey"
            columns: ["dimension_id"]
            isOneToOne: false
            referencedRelation: "dimensions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_questions_generated_question_id_fkey"
            columns: ["generated_question_id"]
            isOneToOne: false
            referencedRelation: "generated_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          created_at: string
          id: number
          metadata: NonNullable<Json>
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: never
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: never
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      background_jobs: {
        Row: {
          attempt_count: number
          available_at: string
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          job_type: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          payload: NonNullable<Json>
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          available_at?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key: string
          job_type: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          payload?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          available_at?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string
          job_type?: string
          last_error?: string | null
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          payload?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      consent_records: {
        Row: {
          created_at: string
          granted: boolean
          id: number
          kind: Database["public"]["Enums"]["consent_kind"]
          policy_version: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted: boolean
          id?: never
          kind: Database["public"]["Enums"]["consent_kind"]
          policy_version: string
          source: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted?: boolean
          id?: never
          kind?: Database["public"]["Enums"]["consent_kind"]
          policy_version?: string
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          client_hash: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          client_hash?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          topic: string
        }
        Update: {
          client_hash?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          topic?: string
        }
        Relationships: []
      }
      development_activities: {
        Row: {
          active: boolean
          body: NonNullable<Json>
          created_at: string
          difficulty: Database["public"]["Enums"]["difficulty_level"]
          dimension_slugs: string[]
          duration_minutes: number
          id: string
          kind: Database["public"]["Enums"]["activity_kind"]
          resource_source: string | null
          resource_url: string | null
          slug: string
          sort_order: number
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body: NonNullable<Json>
          created_at?: string
          difficulty?: Database["public"]["Enums"]["difficulty_level"]
          dimension_slugs?: string[]
          duration_minutes: number
          id?: string
          kind: Database["public"]["Enums"]["activity_kind"]
          resource_source?: string | null
          resource_url?: string | null
          slug: string
          sort_order?: number
          summary: string
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          body?: NonNullable<Json>
          created_at?: string
          difficulty?: Database["public"]["Enums"]["difficulty_level"]
          dimension_slugs?: string[]
          duration_minutes?: number
          id?: string
          kind?: Database["public"]["Enums"]["activity_kind"]
          resource_source?: string | null
          resource_url?: string | null
          slug?: string
          sort_order?: number
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      dimension_observations: {
        Row: {
          attempt_id: string
          created_at: string
          dimension_id: number
          evaluation_id: string
          evidence_level: Database["public"]["Enums"]["evidence_level"]
          id: string
          observation: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          dimension_id: number
          evaluation_id: string
          evidence_level: Database["public"]["Enums"]["evidence_level"]
          id?: string
          observation: string
          user_id: string
        }
        Update: {
          attempt_id?: string
          created_at?: string
          dimension_id?: number
          evaluation_id?: string
          evidence_level?: Database["public"]["Enums"]["evidence_level"]
          id?: string
          observation?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dimension_observations_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "assessment_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dimension_observations_dimension_id_fkey"
            columns: ["dimension_id"]
            isOneToOne: false
            referencedRelation: "dimensions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dimension_observations_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
        ]
      }
      dimension_subskills: {
        Row: {
          active: boolean
          description: string
          dimension_id: number
          id: number
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          description: string
          dimension_id: number
          id?: never
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          description?: string
          dimension_id?: number
          id?: never
          name?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "dimension_subskills_dimension_id_fkey"
            columns: ["dimension_id"]
            isOneToOne: false
            referencedRelation: "dimensions"
            referencedColumns: ["id"]
          },
        ]
      }
      dimensions: {
        Row: {
          active: boolean
          boundaries: string
          definition: string
          evaluation_criteria: NonNullable<Json>
          framework_version: string
          id: number
          name: string
          question_guidance: string
          revision: number
          slug: string
          sort_order: number
          summary: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          boundaries: string
          definition: string
          evaluation_criteria?: NonNullable<Json>
          framework_version: string
          id: number
          name: string
          question_guidance: string
          revision?: number
          slug: string
          sort_order: number
          summary: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          active?: boolean
          boundaries?: string
          definition?: string
          evaluation_criteria?: NonNullable<Json>
          framework_version?: string
          id?: number
          name?: string
          question_guidance?: string
          revision?: number
          slug?: string
          sort_order?: number
          summary?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      evaluation_versions: {
        Row: {
          created_at: string
          description: string
          id: number
          kind: string
          rubric_version: string
          schema_version: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: never
          kind: string
          rubric_version: string
          schema_version: string
          version: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: never
          kind?: string
          rubric_version?: string
          schema_version?: string
          version?: string
        }
        Relationships: []
      }
      evaluations: {
        Row: {
          attempt_id: string
          completed_at: string | null
          created_at: string
          error_code: string | null
          error_message: string | null
          estimated_cost_usd: number | null
          evaluation_version_id: number | null
          id: string
          input_tokens: number | null
          is_current: boolean
          latency_ms: number | null
          model: string | null
          output_tokens: number | null
          prompt_version: string
          provider: string | null
          report: Json | null
          rubric_version: string
          run_number: number
          started_at: string | null
          status: Database["public"]["Enums"]["evaluation_status"]
          triggered_by: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          completed_at?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          estimated_cost_usd?: number | null
          evaluation_version_id?: number | null
          id?: string
          input_tokens?: number | null
          is_current?: boolean
          latency_ms?: number | null
          model?: string | null
          output_tokens?: number | null
          prompt_version: string
          provider?: string | null
          report?: Json | null
          rubric_version: string
          run_number?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["evaluation_status"]
          triggered_by: string
          user_id: string
        }
        Update: {
          attempt_id?: string
          completed_at?: string | null
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          estimated_cost_usd?: number | null
          evaluation_version_id?: number | null
          id?: string
          input_tokens?: number | null
          is_current?: boolean
          latency_ms?: number | null
          model?: string | null
          output_tokens?: number | null
          prompt_version?: string
          provider?: string | null
          report?: Json | null
          rubric_version?: string
          run_number?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["evaluation_status"]
          triggered_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "assessment_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_evaluation_version_id_fkey"
            columns: ["evaluation_version_id"]
            isOneToOne: false
            referencedRelation: "evaluation_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      faq_items: {
        Row: {
          answer: string
          id: number
          published: boolean
          question: string
          sort_order: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          answer: string
          id?: never
          published?: boolean
          question: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          answer?: string
          id?: never
          published?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      generated_questions: {
        Row: {
          context_type: string | null
          created_at: string
          difficulty: Database["public"]["Enums"]["difficulty_level"]
          dimension_id: number
          framework_version: string
          generation_log_id: string | null
          id: string
          last_served_at: string | null
          normalized_text: string
          prompt_version: string | null
          rationale: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source: Database["public"]["Enums"]["question_source"]
          status: Database["public"]["Enums"]["question_status"]
          subskill_id: number | null
          text: string
          times_served: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          context_type?: string | null
          created_at?: string
          difficulty: Database["public"]["Enums"]["difficulty_level"]
          dimension_id: number
          framework_version: string
          generation_log_id?: string | null
          id?: string
          last_served_at?: string | null
          normalized_text: string
          prompt_version?: string | null
          rationale?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source: Database["public"]["Enums"]["question_source"]
          status: Database["public"]["Enums"]["question_status"]
          subskill_id?: number | null
          text: string
          times_served?: number
          updated_at?: string
        }
        Update: {
          context_type?: string | null
          created_at?: string
          difficulty?: Database["public"]["Enums"]["difficulty_level"]
          dimension_id?: number
          framework_version?: string
          generation_log_id?: string | null
          id?: string
          last_served_at?: string | null
          normalized_text?: string
          prompt_version?: string | null
          rationale?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: Database["public"]["Enums"]["question_source"]
          status?: Database["public"]["Enums"]["question_status"]
          subskill_id?: number | null
          text?: string
          times_served?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "generated_questions_dimension_id_fkey"
            columns: ["dimension_id"]
            isOneToOne: false
            referencedRelation: "dimensions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_questions_generation_log_id_fkey"
            columns: ["generation_log_id"]
            isOneToOne: false
            referencedRelation: "question_generation_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_questions_subskill_id_fkey"
            columns: ["subskill_id"]
            isOneToOne: false
            referencedRelation: "dimension_subskills"
            referencedColumns: ["id"]
          },
        ]
      }
      product_events: {
        Row: {
          created_at: string
          id: number
          name: string
          properties: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
          properties?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
          properties?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      question_generation_logs: {
        Row: {
          accepted_count: number
          created_at: string
          difficulty: Database["public"]["Enums"]["difficulty_level"] | null
          dimension_id: number | null
          error_message: string | null
          estimated_cost_usd: number | null
          id: string
          input_tokens: number | null
          latency_ms: number | null
          model: string
          output_tokens: number | null
          prompt_version: string
          provider: string
          purpose: string
          rejected_count: number
          rejection_reasons: NonNullable<Json>
          requested_count: number
          status: string
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_count?: number
          created_at?: string
          difficulty?: Database["public"]["Enums"]["difficulty_level"] | null
          dimension_id?: number | null
          error_message?: string | null
          estimated_cost_usd?: number | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number | null
          model: string
          output_tokens?: number | null
          prompt_version: string
          provider: string
          purpose: string
          rejected_count?: number
          rejection_reasons?: NonNullable<Json>
          requested_count?: number
          status: string
          triggered_by?: string | null
        }
        Update: {
          accepted_count?: number
          created_at?: string
          difficulty?: Database["public"]["Enums"]["difficulty_level"] | null
          dimension_id?: number | null
          error_message?: string | null
          estimated_cost_usd?: number | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number | null
          model?: string
          output_tokens?: number | null
          prompt_version?: string
          provider?: string
          purpose?: string
          rejected_count?: number
          rejection_reasons?: NonNullable<Json>
          requested_count?: number
          status?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "question_generation_logs_dimension_id_fkey"
            columns: ["dimension_id"]
            isOneToOne: false
            referencedRelation: "dimensions"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_events: {
        Row: {
          bucket: string
          created_at: string
          id: number
          subject: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          created_at?: string
          id?: never
          subject: string
        }
        Update: {
          bucket?: string
          created_at?: string
          id?: never
          subject?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_processing_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_retry_background_job: {
        Args: { p_job_id: string }
        Returns: boolean
      }
      claim_answer_evaluation_jobs: {
        Args: { p_limit?: number; p_worker_id: string }
        Returns: {
          attempt_count: number
          available_at: string
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          job_type: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          payload: NonNullable<Json>
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_attempt_report_jobs: {
        Args: { p_limit?: number; p_worker_id: string }
        Returns: {
          attempt_count: number
          available_at: string
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          job_type: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          payload: NonNullable<Json>
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_background_jobs: {
        Args: { p_limit?: number; p_worker_id: string }
        Returns: {
          attempt_count: number
          available_at: string
          completed_at: string | null
          created_at: string
          id: string
          idempotency_key: string
          job_type: string
          last_error: string | null
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          payload: NonNullable<Json>
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "background_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_assessment_attempt: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      is_mindgate_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      save_assessment_answer: {
        Args: {
          p_assessment_question_id: string
          p_attempt_id: string
          p_draft_text: string
        }
        Returns: undefined
      }
      submit_assessment_attempt: {
        Args: { p_attempt_id: string }
        Returns: undefined
      }
    }
    Enums: {
      activity_kind:
        | "reasoning"
        | "problem_solving"
        | "reflection"
        | "financial_literacy"
        | "leadership"
        | "collaboration"
        | "resource"
      activity_status: "started" | "completed"
      attempt_status:
        | "draft"
        | "submitted"
        | "evaluating"
        | "evaluated"
        | "evaluation_failed"
      consent_kind: "terms" | "privacy" | "ai_processing" | "marketing"
      difficulty_level: "foundation" | "applied" | "advanced"
      evaluation_status: "pending" | "running" | "succeeded" | "failed"
      evidence_level: "limited" | "some" | "clear" | "strong"
      question_source: "seed" | "ai_pool" | "ai_on_demand" | "admin"
      question_status:
        | "pending_review"
        | "approved"
        | "auto_approved"
        | "rejected"
        | "deactivated"
      staff_role: "admin" | "reviewer"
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
    Enums: {
      activity_kind: [
        "reasoning",
        "problem_solving",
        "reflection",
        "financial_literacy",
        "leadership",
        "collaboration",
        "resource",
      ],
      activity_status: ["started", "completed"],
      attempt_status: [
        "draft",
        "submitted",
        "evaluating",
        "evaluated",
        "evaluation_failed",
      ],
      consent_kind: ["terms", "privacy", "ai_processing", "marketing"],
      difficulty_level: ["foundation", "applied", "advanced"],
      evaluation_status: ["pending", "running", "succeeded", "failed"],
      evidence_level: ["limited", "some", "clear", "strong"],
      question_source: ["seed", "ai_pool", "ai_on_demand", "admin"],
      question_status: [
        "pending_review",
        "approved",
        "auto_approved",
        "rejected",
        "deactivated",
      ],
      staff_role: ["admin", "reviewer"],
    },
  },
} as const
