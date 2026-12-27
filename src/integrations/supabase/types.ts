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
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      academic_calendar: {
        Row: {
          academic_year: string
          created_at: string | null
          description: string | null
          end_date: string | null
          event_type: string
          id: string
          is_all_day: boolean | null
          semester: number | null
          start_date: string
          title: string
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          event_type?: string
          id?: string
          is_all_day?: boolean | null
          semester?: number | null
          start_date: string
          title: string
        }
        Update: {
          academic_year?: string
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          event_type?: string
          id?: string
          is_all_day?: boolean | null
          semester?: number | null
          start_date?: string
          title?: string
        }
        Relationships: []
      }
      action_plan_milestones: {
        Row: {
          created_at: string | null
          due_date: string | null
          id: string
          notes: string | null
          progress_pct: number | null
          project_id: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          progress_pct?: number | null
          project_id: string
          status?: string
          title: string
        }
        Update: {
          created_at?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          progress_pct?: number | null
          project_id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "action_plan_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "action_plan_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      action_plan_projects: {
        Row: {
          budget: number | null
          code: string | null
          created_at: string | null
          end_date: string | null
          fiscal_year: number
          id: string
          kpi: string | null
          name: string
          notes: string | null
          responsible_staff_id: string | null
          start_date: string | null
          status: string
          strategy: string | null
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          code?: string | null
          created_at?: string | null
          end_date?: string | null
          fiscal_year: number
          id?: string
          kpi?: string | null
          name: string
          notes?: string | null
          responsible_staff_id?: string | null
          start_date?: string | null
          status?: string
          strategy?: string | null
        }
        Update: {
          budget?: number | null
          code?: string | null
          created_at?: string | null
          end_date?: string | null
          fiscal_year?: number
          id?: string
          kpi?: string | null
          name?: string
          notes?: string | null
          responsible_staff_id?: string | null
          start_date?: string | null
          status?: string
          strategy?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "action_plan_projects_responsible_staff_id_fkey"
            columns: ["responsible_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "action_plan_projects_responsible_staff_id_fkey"
            columns: ["responsible_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      administrators: {
        Row: {
          created_at: string | null
          education: string | null
          email: string | null
          id: string
          name: string
          order_position: number | null
          phone: string | null
          photo_url: string | null
          position: string
          quote: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          education?: string | null
          email?: string | null
          id?: string
          name: string
          order_position?: number | null
          phone?: string | null
          photo_url?: string | null
          position: string
          quote?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          education?: string | null
          email?: string | null
          id?: string
          name?: string
          order_position?: number | null
          phone?: string | null
          photo_url?: string | null
          position?: string
          quote?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      admissions: {
        Row: {
          address: string | null
          birth_date: string | null
          created_at: string | null
          gender: string | null
          grade_applying: string
          id: string
          notes: string | null
          parent_email: string | null
          parent_name: string
          parent_phone: string
          previous_school: string | null
          program_applying: string
          status: string
          student_id_card: string | null
          student_name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          birth_date?: string | null
          created_at?: string | null
          gender?: string | null
          grade_applying: string
          id?: string
          notes?: string | null
          parent_email?: string | null
          parent_name: string
          parent_phone: string
          previous_school?: string | null
          program_applying: string
          status?: string
          student_id_card?: string | null
          student_name: string
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          birth_date?: string | null
          created_at?: string | null
          gender?: string | null
          grade_applying?: string
          id?: string
          notes?: string | null
          parent_email?: string | null
          parent_name?: string
          parent_phone?: string
          previous_school?: string | null
          program_applying?: string
          status?: string
          student_id_card?: string | null
          student_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_assist_log: {
        Row: {
          cached_input_tokens: number | null
          created_at: string
          duration_ms: number | null
          error: string | null
          id: string
          input_tokens: number | null
          mode: string
          model: string
          output_chars: number | null
          output_tokens: number | null
          prompt_chars: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cached_input_tokens?: number | null
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: string
          input_tokens?: number | null
          mode: string
          model: string
          output_chars?: number | null
          output_tokens?: number | null
          prompt_chars?: number | null
          user_id?: string | null
        }
        Update: {
          cached_input_tokens?: number | null
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: string
          input_tokens?: number | null
          mode?: string
          model?: string
          output_chars?: number | null
          output_tokens?: number | null
          prompt_chars?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      alumni_event_attendees: {
        Row: {
          alumni_profile_id: string | null
          event_id: string
          guest_name: string
          guest_phone: string | null
          id: string
          notes: string | null
          party_size: number
          responded_at: string
        }
        ComputedFields: never
        Insert: {
          alumni_profile_id?: string | null
          event_id: string
          guest_name: string
          guest_phone?: string | null
          id?: string
          notes?: string | null
          party_size?: number
          responded_at?: string
        }
        Update: {
          alumni_profile_id?: string | null
          event_id?: string
          guest_name?: string
          guest_phone?: string | null
          id?: string
          notes?: string | null
          party_size?: number
          responded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alumni_event_attendees_alumni_profile_id_fkey"
            columns: ["alumni_profile_id"]
            isOneToOne: false
            referencedRelation: "alumni_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alumni_event_attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "alumni_events"
            referencedColumns: ["id"]
          },
        ]
      }
      alumni_events: {
        Row: {
          attendee_count: number
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string
          id: string
          is_published: boolean
          location: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          attendee_count?: number
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date: string
          id?: string
          is_published?: boolean
          location?: string | null
          title: string
        }
        Update: {
          attendee_count?: number
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string
          id?: string
          is_published?: boolean
          location?: string | null
          title?: string
        }
        Relationships: []
      }
      alumni_profiles: {
        Row: {
          bio: string | null
          contact_email_public: string | null
          contact_phone_public: string | null
          current_career: string | null
          current_school: string | null
          current_workplace: string | null
          full_name: string
          graduation_class: string | null
          graduation_year: number
          id: string
          is_featured: boolean
          is_verified: boolean
          nickname: string | null
          photo_url: string | null
          submitted_at: string
          user_id: string | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          contact_email_public?: string | null
          contact_phone_public?: string | null
          current_career?: string | null
          current_school?: string | null
          current_workplace?: string | null
          full_name: string
          graduation_class?: string | null
          graduation_year: number
          id?: string
          is_featured?: boolean
          is_verified?: boolean
          nickname?: string | null
          photo_url?: string | null
          submitted_at?: string
          user_id?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          bio?: string | null
          contact_email_public?: string | null
          contact_phone_public?: string | null
          current_career?: string | null
          current_school?: string | null
          current_workplace?: string | null
          full_name?: string
          graduation_class?: string | null
          graduation_year?: number
          id?: string
          is_featured?: boolean
          is_verified?: boolean
          nickname?: string | null
          photo_url?: string | null
          submitted_at?: string
          user_id?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      assignment_submissions: {
        Row: {
          assignment_id: string
          attachment_url: string | null
          body: string | null
          graded_at: string | null
          graded_by: string | null
          id: string
          score: number | null
          student_id: string
          submitted_at: string
          submitted_by: string | null
          teacher_comment: string | null
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          attachment_url?: string | null
          body?: string | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          score?: number | null
          student_id: string
          submitted_at?: string
          submitted_by?: string | null
          teacher_comment?: string | null
        }
        Update: {
          assignment_id?: string
          attachment_url?: string | null
          body?: string | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          score?: number | null
          student_id?: string
          submitted_at?: string
          submitted_by?: string | null
          teacher_comment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "assignment_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "assignment_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      assignments: {
        Row: {
          attachment_url: string | null
          class: string
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string
          id: string
          is_archived: boolean
          max_score: number | null
          room: string | null
          subject: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          class: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date: string
          id?: string
          is_archived?: boolean
          max_score?: number | null
          room?: string | null
          subject?: string | null
          title: string
        }
        Update: {
          attachment_url?: string | null
          class?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string
          id?: string
          is_archived?: boolean
          max_score?: number | null
          room?: string | null
          subject?: string | null
          title?: string
        }
        Relationships: []
      }
      attendance_records: {
        Row: {
          attendance_date: string
          created_at: string | null
          id: string
          notes: string | null
          recorded_by: string | null
          recorded_by_administrator_id: string | null
          recorded_by_staff_id: string | null
          status: string
          student_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          attendance_date: string
          created_at?: string | null
          id?: string
          notes?: string | null
          recorded_by?: string | null
          recorded_by_administrator_id?: string | null
          recorded_by_staff_id?: string | null
          status: string
          student_id?: string | null
          updated_at?: string | null
        }
        Update: {
          attendance_date?: string
          created_at?: string | null
          id?: string
          notes?: string | null
          recorded_by?: string | null
          recorded_by_administrator_id?: string | null
          recorded_by_staff_id?: string | null
          status?: string
          student_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_recorded_by_administrator_id_fkey"
            columns: ["recorded_by_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "attendance_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "attendance_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "attendance_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      budget_categories: {
        Row: {
          allocated: number
          code: string | null
          created_at: string | null
          description: string | null
          fiscal_year: number
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          allocated?: number
          code?: string | null
          created_at?: string | null
          description?: string | null
          fiscal_year: number
          id?: string
          name: string
        }
        Update: {
          allocated?: number
          code?: string | null
          created_at?: string | null
          description?: string | null
          fiscal_year?: number
          id?: string
          name?: string
        }
        Relationships: []
      }
      budget_transactions: {
        Row: {
          amount: number
          category_id: string
          created_at: string | null
          doc_ref: string | null
          id: string
          note: string | null
          posted_by: string | null
          txn_date: string
          txn_type: string
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category_id: string
          created_at?: string | null
          doc_ref?: string | null
          id?: string
          note?: string | null
          posted_by?: string | null
          txn_date?: string
          txn_type?: string
          vendor?: string | null
        }
        Update: {
          amount?: number
          category_id?: string
          created_at?: string | null
          doc_ref?: string | null
          id?: string
          note?: string | null
          posted_by?: string | null
          txn_date?: string
          txn_type?: string
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "budget_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "v_budget_summary"
            referencedColumns: ["category_id"]
          },
        ]
      }
      c2_custom_game_plans: {
        Row: {
          created_at: string | null
          id: string
          project_name: string
          steps: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          project_name?: string
          steps?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          project_name?: string
          steps?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: []
      }
      cctv_cameras: {
        Row: {
          created_at: string
          hls_url: string
          id: string
          is_active: boolean
          lat: number | null
          lng: number | null
          location_label: string | null
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hls_url: string
          id?: string
          is_active?: boolean
          lat?: number | null
          lng?: number | null
          location_label?: string | null
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          hls_url?: string
          id?: string
          is_active?: boolean
          lat?: number | null
          lng?: number | null
          location_label?: string | null
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          attachment_type: string | null
          attachment_url: string | null
          body: string | null
          created_at: string
          id: string
          read_at: string | null
          sender_user_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_type?: string | null
          attachment_url?: string | null
          body?: string | null
          created_at?: string
          id?: string
          read_at?: string | null
          sender_user_id: string
          thread_id: string
        }
        Update: {
          attachment_type?: string | null
          attachment_url?: string | null
          body?: string | null
          created_at?: string
          id?: string
          read_at?: string | null
          sender_user_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          last_message_preview: string | null
          parent_user_id: string
          student_id: string | null
          subject: string | null
          teacher_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          parent_user_id: string
          student_id?: string | null
          subject?: string | null
          teacher_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          parent_user_id?: string
          student_id?: string | null
          subject?: string | null
          teacher_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_threads_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "chat_threads_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "chat_threads_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_threads_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      class_photo_tags: {
        Row: {
          created_at: string
          id: string
          photo_id: string
          radius_pct: number
          student_id: string
          tagged_by: string | null
          x_pct: number
          y_pct: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          photo_id: string
          radius_pct?: number
          student_id: string
          tagged_by?: string | null
          x_pct: number
          y_pct: number
        }
        Update: {
          created_at?: string
          id?: string
          photo_id?: string
          radius_pct?: number
          student_id?: string
          tagged_by?: string | null
          x_pct?: number
          y_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "class_photo_tags_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: false
            referencedRelation: "class_photos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_photo_tags_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "class_photo_tags_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "class_photo_tags_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_photo_tags_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      class_photos: {
        Row: {
          caption: string | null
          class: string
          created_at: string
          id: string
          photo_url: string
          room: string | null
          taken_at: string | null
          title: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          class: string
          created_at?: string
          id?: string
          photo_url: string
          room?: string | null
          taken_at?: string | null
          title?: string | null
          uploaded_by?: string | null
        }
        Update: {
          caption?: string | null
          class?: string
          created_at?: string
          id?: string
          photo_url?: string
          room?: string | null
          taken_at?: string | null
          title?: string | null
          uploaded_by?: string | null
        }
        Relationships: []
      }
      class_schedules: {
        Row: {
          academic_year: string
          created_at: string | null
          day_of_week: number
          end_time: string | null
          grade: string
          id: string
          period: number
          room: string | null
          semester: number | null
          staff_id: string | null
          start_time: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          created_at?: string | null
          day_of_week: number
          end_time?: string | null
          grade: string
          id?: string
          period: number
          room?: string | null
          semester?: number | null
          staff_id?: string | null
          start_time?: string | null
          subject: string
        }
        Update: {
          academic_year?: string
          created_at?: string | null
          day_of_week?: number
          end_time?: string | null
          grade?: string
          id?: string
          period?: number
          room?: string | null
          semester?: number | null
          staff_id?: string | null
          start_time?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_schedules_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_schedules_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      classroom_board_quiz_logs: {
        Row: {
          chosen_label: string | null
          created_at: string
          id: string
          is_correct: boolean
          media_slug: string
          points_after: number
          points_delta: number
          question_key: string | null
          recorded_by: string | null
          round_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          chosen_label?: string | null
          created_at?: string
          id?: string
          is_correct: boolean
          media_slug: string
          points_after: number
          points_delta: number
          question_key?: string | null
          recorded_by?: string | null
          round_id: string
          student_id: string
        }
        Update: {
          chosen_label?: string | null
          created_at?: string
          id?: string
          is_correct?: boolean
          media_slug?: string
          points_after?: number
          points_delta?: number
          question_key?: string | null
          recorded_by?: string | null
          round_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_board_quiz_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "classroom_board_quiz_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "classroom_board_quiz_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_board_quiz_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      classroom_board_quiz_scores: {
        Row: {
          best_streak: number
          class_name: string
          correct_count: number
          current_streak: number
          id: string
          last_delta: number
          media_slug: string
          questions_answered: number
          student_id: string
          total_points: number
          updated_at: string
          wrong_count: number
        }
        ComputedFields: never
        Insert: {
          best_streak?: number
          class_name?: string
          correct_count?: number
          current_streak?: number
          id?: string
          last_delta?: number
          media_slug: string
          questions_answered?: number
          student_id: string
          total_points?: number
          updated_at?: string
          wrong_count?: number
        }
        Update: {
          best_streak?: number
          class_name?: string
          correct_count?: number
          current_streak?: number
          id?: string
          last_delta?: number
          media_slug?: string
          questions_answered?: number
          student_id?: string
          total_points?: number
          updated_at?: string
          wrong_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "classroom_board_quiz_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "classroom_board_quiz_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "classroom_board_quiz_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_board_quiz_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      classroom_competition_attempts: {
        Row: {
          attempt_no: number
          competition_id: string
          created_at: string
          device_id: string
          id: string
          idempotency_key: string
          is_correct: boolean
          question_id: string
          response: NonNullable<Json>
          response_ms: number
          team_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_no: number
          competition_id: string
          created_at?: string
          device_id: string
          id?: string
          idempotency_key: string
          is_correct: boolean
          question_id: string
          response: NonNullable<Json>
          response_ms: number
          team_id: string
        }
        Update: {
          attempt_no?: number
          competition_id?: string
          created_at?: string
          device_id?: string
          id?: string
          idempotency_key?: string
          is_correct?: boolean
          question_id?: string
          response?: NonNullable<Json>
          response_ms?: number
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_competition_attempts_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_competition_attempts_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "classroom_competition_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_competition_attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "classroom_competition_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_competition_attempts_team_id_competition_id_fkey"
            columns: ["team_id", "competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competition_teams"
            referencedColumns: ["id", "competition_id"]
          },
        ]
      }
      classroom_competition_devices: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          competition_id: string
          created_at: string
          display_name: string
          expires_at: string
          id: string
          last_seen_at: string
          status: Database["public"]["Enums"]["classroom_competition_device_status"]
          team_id: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          competition_id: string
          created_at?: string
          display_name: string
          expires_at: string
          id?: string
          last_seen_at?: string
          status?: Database["public"]["Enums"]["classroom_competition_device_status"]
          team_id?: string | null
          token_hash: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          competition_id?: string
          created_at?: string
          display_name?: string
          expires_at?: string
          id?: string
          last_seen_at?: string
          status?: Database["public"]["Enums"]["classroom_competition_device_status"]
          team_id?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_competition_devices_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_competition_devices_team_id_competition_id_fkey"
            columns: ["team_id", "competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competition_teams"
            referencedColumns: ["id", "competition_id"]
          },
        ]
      }
      classroom_competition_members: {
        Row: {
          competition_id: string
          created_at: string
          id: string
          roster_order: number
          student_id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          competition_id: string
          created_at?: string
          id?: string
          roster_order?: number
          student_id: string
          team_id: string
        }
        Update: {
          competition_id?: string
          created_at?: string
          id?: string
          roster_order?: number
          student_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_competition_members_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_competition_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "classroom_competition_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "classroom_competition_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_competition_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "classroom_competition_members_team_id_competition_id_fkey"
            columns: ["team_id", "competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competition_teams"
            referencedColumns: ["id", "competition_id"]
          },
        ]
      }
      classroom_competition_questions: {
        Row: {
          activity_key: string
          answer_key: NonNullable<Json>
          canonical_key: string
          competition_id: string
          created_at: string
          difficulty: string
          id: string
          is_tiebreak: boolean
          prompt: NonNullable<Json>
          sequence_no: number
          team_id: string | null
          validator_version: string
        }
        ComputedFields: never
        Insert: {
          activity_key: string
          answer_key: NonNullable<Json>
          canonical_key: string
          competition_id: string
          created_at?: string
          difficulty: string
          id?: string
          is_tiebreak?: boolean
          prompt: NonNullable<Json>
          sequence_no: number
          team_id?: string | null
          validator_version: string
        }
        Update: {
          activity_key?: string
          answer_key?: NonNullable<Json>
          canonical_key?: string
          competition_id?: string
          created_at?: string
          difficulty?: string
          id?: string
          is_tiebreak?: boolean
          prompt?: NonNullable<Json>
          sequence_no?: number
          team_id?: string | null
          validator_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_competition_questions_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_competition_questions_team_id_competition_id_fkey"
            columns: ["team_id", "competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competition_teams"
            referencedColumns: ["id", "competition_id"]
          },
        ]
      }
      classroom_competition_results: {
        Row: {
          competition_id: string
          created_at: string
          final_score: number
          id: string
          league_points: number
          locked_count: number
          outcome: Database["public"]["Enums"]["classroom_competition_outcome"]
          rank: number
          response_ms_total: number
          team_id: string
          wrong_count: number
        }
        ComputedFields: never
        Insert: {
          competition_id: string
          created_at?: string
          final_score: number
          id?: string
          league_points: number
          locked_count: number
          outcome: Database["public"]["Enums"]["classroom_competition_outcome"]
          rank: number
          response_ms_total: number
          team_id: string
          wrong_count: number
        }
        Update: {
          competition_id?: string
          created_at?: string
          final_score?: number
          id?: string
          league_points?: number
          locked_count?: number
          outcome?: Database["public"]["Enums"]["classroom_competition_outcome"]
          rank?: number
          response_ms_total?: number
          team_id?: string
          wrong_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "classroom_competition_results_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_competition_results_team_id_competition_id_fkey"
            columns: ["team_id", "competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competition_teams"
            referencedColumns: ["id", "competition_id"]
          },
        ]
      }
      classroom_competition_teams: {
        Row: {
          color_key: string
          competition_id: string
          created_at: string
          current_question_index: number
          id: string
          locked_count: number
          name: string
          question_started_at: string | null
          response_ms_total: number
          score: number
          sort_order: number
          wrong_count: number
        }
        ComputedFields: never
        Insert: {
          color_key: string
          competition_id: string
          created_at?: string
          current_question_index?: number
          id?: string
          locked_count?: number
          name: string
          question_started_at?: string | null
          response_ms_total?: number
          score?: number
          sort_order: number
          wrong_count?: number
        }
        Update: {
          color_key?: string
          competition_id?: string
          created_at?: string
          current_question_index?: number
          id?: string
          locked_count?: number
          name?: string
          question_started_at?: string | null
          response_ms_total?: number
          score?: number
          sort_order?: number
          wrong_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "classroom_competition_teams_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "classroom_competitions"
            referencedColumns: ["id"]
          },
        ]
      }
      classroom_competitions: {
        Row: {
          activity_key: string
          attempt_limit: number
          cancelled_at: string | null
          class_name: string
          created_at: string
          difficulty: string
          duration_seconds: number
          ends_at: string | null
          engine_version: string
          finished_at: string | null
          grade_level: string
          id: string
          owner_user_id: string
          paused_at: string | null
          paused_remaining_seconds: number | null
          question_count: number
          question_distribution: string
          room_code: string
          seed: number
          settings: NonNullable<Json>
          started_at: string | null
          status: Database["public"]["Enums"]["classroom_competition_status"]
          subject_key: string
          updated_at: string
          winner_team_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_key: string
          attempt_limit?: number
          cancelled_at?: string | null
          class_name: string
          created_at?: string
          difficulty: string
          duration_seconds: number
          ends_at?: string | null
          engine_version: string
          finished_at?: string | null
          grade_level?: string
          id?: string
          owner_user_id: string
          paused_at?: string | null
          paused_remaining_seconds?: number | null
          question_count: number
          question_distribution: string
          room_code: string
          seed: number
          settings?: NonNullable<Json>
          started_at?: string | null
          status?: Database["public"]["Enums"]["classroom_competition_status"]
          subject_key?: string
          updated_at?: string
          winner_team_id?: string | null
        }
        Update: {
          activity_key?: string
          attempt_limit?: number
          cancelled_at?: string | null
          class_name?: string
          created_at?: string
          difficulty?: string
          duration_seconds?: number
          ends_at?: string | null
          engine_version?: string
          finished_at?: string | null
          grade_level?: string
          id?: string
          owner_user_id?: string
          paused_at?: string | null
          paused_remaining_seconds?: number | null
          question_count?: number
          question_distribution?: string
          room_code?: string
          seed?: number
          settings?: NonNullable<Json>
          started_at?: string | null
          status?: Database["public"]["Enums"]["classroom_competition_status"]
          subject_key?: string
          updated_at?: string
          winner_team_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classroom_competitions_winner_team_fk"
            columns: ["winner_team_id", "id"]
            isOneToOne: false
            referencedRelation: "classroom_competition_teams"
            referencedColumns: ["id", "competition_id"]
          },
        ]
      }
      classroom_goals: {
        Row: {
          class: string
          created_at: string | null
          id: string
          is_active: boolean | null
          reward: string
          room: string
          target_xp: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          class: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          reward?: string
          room?: string
          target_xp?: number
          updated_at?: string | null
        }
        Update: {
          class?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          reward?: string
          room?: string
          target_xp?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      classroom_privileges: {
        Row: {
          class: string
          created_at: string | null
          created_by: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          room: string | null
          stock: number | null
          title: string
          updated_at: string | null
          virtue_points_cost: number
        }
        ComputedFields: never
        Insert: {
          class: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          room?: string | null
          stock?: number | null
          title: string
          updated_at?: string | null
          virtue_points_cost?: number
        }
        Update: {
          class?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          room?: string | null
          stock?: number | null
          title?: string
          updated_at?: string | null
          virtue_points_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "classroom_privileges_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classroom_privileges_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      conduct_scores: {
        Row: {
          academic_year: string
          category: string
          created_at: string | null
          id: string
          reason: string
          recorded_by: string | null
          recorded_by_administrator_id: string | null
          recorded_by_staff_id: string | null
          reward_claim_id: string | null
          score: number
          semester: string
          student_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          category?: string
          created_at?: string | null
          id?: string
          reason: string
          recorded_by?: string | null
          recorded_by_administrator_id?: string | null
          recorded_by_staff_id?: string | null
          reward_claim_id?: string | null
          score?: number
          semester: string
          student_id: string
          type: string
        }
        Update: {
          academic_year?: string
          category?: string
          created_at?: string | null
          id?: string
          reason?: string
          recorded_by?: string | null
          recorded_by_administrator_id?: string | null
          recorded_by_staff_id?: string | null
          reward_claim_id?: string | null
          score?: number
          semester?: string
          student_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "conduct_scores_recorded_by_administrator_id_fkey"
            columns: ["recorded_by_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conduct_scores_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conduct_scores_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "conduct_scores_reward_claim_id_fkey"
            columns: ["reward_claim_id"]
            isOneToOne: false
            referencedRelation: "reward_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conduct_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "conduct_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "conduct_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conduct_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      conference_bookings: {
        Row: {
          cancelled_reason: string | null
          created_at: string
          id: string
          parent_user_id: string
          slot_id: string
          status: string
          student_id: string | null
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          cancelled_reason?: string | null
          created_at?: string
          id?: string
          parent_user_id: string
          slot_id: string
          status?: string
          student_id?: string | null
          topic?: string | null
        }
        Update: {
          cancelled_reason?: string | null
          created_at?: string
          id?: string
          parent_user_id?: string
          slot_id?: string
          status?: string
          student_id?: string | null
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conference_bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: true
            referencedRelation: "conference_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conference_bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "conference_bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "conference_bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conference_bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      conference_slots: {
        Row: {
          created_at: string
          duration_min: number
          id: string
          is_cancelled: boolean
          is_published: boolean
          location: string | null
          notes: string | null
          starts_at: string
          teacher_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_min?: number
          id?: string
          is_cancelled?: boolean
          is_published?: boolean
          location?: string | null
          notes?: string | null
          starts_at: string
          teacher_user_id: string
        }
        Update: {
          created_at?: string
          duration_min?: number
          id?: string
          is_cancelled?: boolean
          is_published?: boolean
          location?: string | null
          notes?: string | null
          starts_at?: string
          teacher_user_id?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean | null
          message: string
          name: string
          phone: string | null
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean | null
          message: string
          name: string
          phone?: string | null
          subject: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean | null
          message?: string
          name?: string
          phone?: string | null
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      counseling_records: {
        Row: {
          action_taken: string | null
          concern_type: string | null
          content: string | null
          counselor: string
          created_at: string | null
          followup_date: string | null
          id: string
          session_date: string
          status: string | null
          student_id: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          concern_type?: string | null
          content?: string | null
          counselor: string
          created_at?: string | null
          followup_date?: string | null
          id?: string
          session_date?: string
          status?: string | null
          student_id: string
          topic: string
        }
        Update: {
          action_taken?: string | null
          concern_type?: string | null
          content?: string | null
          counselor?: string
          created_at?: string | null
          followup_date?: string | null
          id?: string
          session_date?: string
          status?: string | null
          student_id?: string
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "counseling_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "counseling_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "counseling_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "counseling_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      curriculum_activities: {
        Row: {
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          order_position: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          order_position?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          order_position?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      curriculum_indicators: {
        Row: {
          created_at: string
          description: string
          grade: string
          id: string
          indicator_code: string
          indicator_kind: string | null
          is_active: boolean
          sort_order: number
          standard_code: string | null
          strand_no: string | null
          strand_title: string | null
          subject_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          grade: string
          id?: string
          indicator_code: string
          indicator_kind?: string | null
          is_active?: boolean
          sort_order?: number
          standard_code?: string | null
          strand_no?: string | null
          strand_title?: string | null
          subject_key: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          grade?: string
          id?: string
          indicator_code?: string
          indicator_kind?: string | null
          is_active?: boolean
          sort_order?: number
          standard_code?: string | null
          strand_no?: string | null
          strand_title?: string | null
          subject_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      curriculum_programs: {
        Row: {
          careers: string[] | null
          color: string | null
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          order_position: number | null
          subjects: string[] | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          careers?: string[] | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          order_position?: number | null
          subjects?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          careers?: string[] | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          order_position?: number | null
          subjects?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      daily_challenge_scores: {
        Row: {
          challenge_date: string
          completed_at: string
          correct_count: number
          duration_sec: number | null
          game_slug: string
          score: number
          student_id: string
          total_questions: number
        }
        ComputedFields: never
        Insert: {
          challenge_date: string
          completed_at?: string
          correct_count: number
          duration_sec?: number | null
          game_slug?: string
          score: number
          student_id: string
          total_questions?: number
        }
        Update: {
          challenge_date?: string
          completed_at?: string
          correct_count?: number
          duration_sec?: number | null
          game_slug?: string
          score?: number
          student_id?: string
          total_questions?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_challenge_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "daily_challenge_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "daily_challenge_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_challenge_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      daily_quest_completions: {
        Row: {
          challenge_date: string
          completed_at: string
          game_slug: string | null
          score: number
          session_id: string | null
          student_id: string
          subject_key: string
        }
        ComputedFields: never
        Insert: {
          challenge_date: string
          completed_at?: string
          game_slug?: string | null
          score: number
          session_id?: string | null
          student_id: string
          subject_key: string
        }
        Update: {
          challenge_date?: string
          completed_at?: string
          game_slug?: string | null
          score?: number
          session_id?: string | null
          student_id?: string
          subject_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_quest_completions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_quest_completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "daily_quest_completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "daily_quest_completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_quest_completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      daily_quest_config: {
        Row: {
          all_complete_points: number
          all_complete_xp: number
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_complete_points?: number
          all_complete_xp?: number
          id?: boolean
          updated_at?: string
        }
        Update: {
          all_complete_points?: number
          all_complete_xp?: number
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      daily_quest_days: {
        Row: {
          all_complete: boolean
          bonus_points: number
          bonus_xp: number
          challenge_date: string
          completed_at: string | null
          completed_count: number
          required_count: number
          streak_days: number
          student_id: string
        }
        ComputedFields: never
        Insert: {
          all_complete?: boolean
          bonus_points?: number
          bonus_xp?: number
          challenge_date: string
          completed_at?: string | null
          completed_count?: number
          required_count?: number
          streak_days?: number
          student_id: string
        }
        Update: {
          all_complete?: boolean
          bonus_points?: number
          bonus_xp?: number
          challenge_date?: string
          completed_at?: string | null
          completed_count?: number
          required_count?: number
          streak_days?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_quest_days_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "daily_quest_days_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "daily_quest_days_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_quest_days_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      daily_quest_subjects: {
        Row: {
          created_at: string
          icon: string | null
          is_active: boolean
          label_th: string
          sort_order: number
          subject_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string | null
          is_active?: boolean
          label_th: string
          sort_order?: number
          subject_key: string
        }
        Update: {
          created_at?: string
          icon?: string | null
          is_active?: boolean
          label_th?: string
          sort_order?: number
          subject_key?: string
        }
        Relationships: []
      }
      data_access_logs: {
        Row: {
          action: string
          actor_role: string | null
          actor_user_id: string | null
          created_at: string
          details: Json | null
          id: string
          ip: string | null
          resource_id: string | null
          resource_type: string
          subject_student_id: string | null
          subject_user_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_role?: string | null
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          ip?: string | null
          resource_id?: string | null
          resource_type: string
          subject_student_id?: string | null
          subject_user_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_role?: string | null
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          ip?: string | null
          resource_id?: string | null
          resource_type?: string
          subject_student_id?: string | null
          subject_user_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      digital_paper_logs: {
        Row: {
          created_at: string
          id: string
          month: number
          note: string | null
          recorded_by: string | null
          sheets_used: number
          year_be: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          month: number
          note?: string | null
          recorded_by?: string | null
          sheets_used?: number
          year_be: number
        }
        Update: {
          created_at?: string
          id?: string
          month?: number
          note?: string | null
          recorded_by?: string | null
          sheets_used?: number
          year_be?: number
        }
        Relationships: [
          {
            foreignKeyName: "digital_paper_logs_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_paper_logs_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      digital_workload_baselines: {
        Row: {
          id: string
          minutes_after: number
          minutes_before: number
          note: string | null
          recorded_at: string
          recorded_by: string | null
          workflow_key: string
          workflow_label: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          minutes_after: number
          minutes_before: number
          note?: string | null
          recorded_at?: string
          recorded_by?: string | null
          workflow_key: string
          workflow_label: string
        }
        Update: {
          id?: string
          minutes_after?: number
          minutes_before?: number
          note?: string | null
          recorded_at?: string
          recorded_by?: string | null
          workflow_key?: string
          workflow_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_workload_baselines_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_workload_baselines_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      doc_category_meta: {
        Row: {
          color_class: string
          created_at: string | null
          description: string | null
          emoji: string | null
          icon_name: string
          is_active: boolean
          key: string
          label: string
          route: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color_class?: string
          created_at?: string | null
          description?: string | null
          emoji?: string | null
          icon_name: string
          is_active?: boolean
          key: string
          label: string
          route: string
          sort_order?: number
        }
        Update: {
          color_class?: string
          created_at?: string | null
          description?: string | null
          emoji?: string | null
          icon_name?: string
          is_active?: boolean
          key?: string
          label?: string
          route?: string
          sort_order?: number
        }
        Relationships: []
      }
      doc_template_definitions: {
        Row: {
          body_template: string
          created_at: string | null
          description: string | null
          emoji: string | null
          fields: NonNullable<Json>
          id: string
          key: string
          name: string
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          body_template: string
          created_at?: string | null
          description?: string | null
          emoji?: string | null
          fields?: NonNullable<Json>
          id?: string
          key: string
          name: string
          sort_order?: number | null
        }
        Update: {
          body_template?: string
          created_at?: string | null
          description?: string | null
          emoji?: string | null
          fields?: NonNullable<Json>
          id?: string
          key?: string
          name?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      doc_template_generations: {
        Row: {
          definition_id: string
          generated_at: string | null
          generated_by: string | null
          id: string
          payload: NonNullable<Json>
          rendered_html: string | null
        }
        ComputedFields: never
        Insert: {
          definition_id: string
          generated_at?: string | null
          generated_by?: string | null
          id?: string
          payload?: NonNullable<Json>
          rendered_html?: string | null
        }
        Update: {
          definition_id?: string
          generated_at?: string | null
          generated_by?: string | null
          id?: string
          payload?: NonNullable<Json>
          rendered_html?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doc_template_generations_definition_id_fkey"
            columns: ["definition_id"]
            isOneToOne: false
            referencedRelation: "doc_template_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      document_categories: {
        Row: {
          color: string | null
          created_at: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          order_position: number | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          order_position?: number | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          order_position?: number | null
        }
        Relationships: []
      }
      documents: {
        Row: {
          academic_year: string | null
          category_id: string | null
          created_at: string | null
          description: string | null
          download_count: number | null
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          is_published: boolean | null
          sort_order: number | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          download_count?: number | null
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          is_published?: boolean | null
          sort_order?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: string | null
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          download_count?: number | null
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          is_published?: boolean | null
          sort_order?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "document_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      donation_campaigns: {
        Row: {
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean
          is_featured: boolean
          promptpay_id: string
          promptpay_owner_name: string | null
          raised_amount: number
          start_date: string
          target_amount: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          promptpay_id: string
          promptpay_owner_name?: string | null
          raised_amount?: number
          start_date?: string
          target_amount?: number | null
          title: string
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          promptpay_id?: string
          promptpay_owner_name?: string | null
          raised_amount?: number
          start_date?: string
          target_amount?: number | null
          title?: string
        }
        Relationships: []
      }
      donations: {
        Row: {
          amount: number
          campaign_id: string | null
          donated_at: string
          donor_email: string | null
          donor_name: string
          donor_phone: string | null
          id: string
          is_anonymous: boolean
          is_verified: boolean
          message: string | null
          notes: string | null
          payment_slip_url: string | null
          receipt_number: string | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          campaign_id?: string | null
          donated_at?: string
          donor_email?: string | null
          donor_name: string
          donor_phone?: string | null
          id?: string
          is_anonymous?: boolean
          is_verified?: boolean
          message?: string | null
          notes?: string | null
          payment_slip_url?: string | null
          receipt_number?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount?: number
          campaign_id?: string | null
          donated_at?: string
          donor_email?: string | null
          donor_name?: string
          donor_phone?: string | null
          id?: string
          is_anonymous?: boolean
          is_verified?: boolean
          message?: string | null
          notes?: string | null
          payment_slip_url?: string | null
          receipt_number?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "donations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "donation_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      educational_hub_categories: {
        Row: {
          category_key: string
          color_class: string
          created_at: string
          description: string | null
          icon_name: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_key: string
          color_class?: string
          created_at?: string
          description?: string | null
          icon_name?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_key?: string
          color_class?: string
          created_at?: string
          description?: string | null
          icon_name?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      educational_hub_items: {
        Row: {
          bgm_preset: string | null
          bgm_url: string | null
          blueprint_id: string | null
          blueprint_json: Json | null
          body_html: string | null
          build_updated_at: string | null
          build_version: string | null
          category_id: string
          character_animation_config: Json | null
          character_attribution_required: boolean
          character_color_config: Json | null
          character_credits_text: string | null
          character_frame_count: number | null
          character_frame_h: number | null
          character_frame_w: number | null
          character_license_summary: string[] | null
          character_sheet_id: string | null
          character_sheet_url: string | null
          character_sheet_url_p2: string | null
          character_source_url: string | null
          corner_badge: string | null
          created_at: string
          description: string | null
          download_count: number
          external_url: string | null
          file_mime: string | null
          file_name: string | null
          file_size: number | null
          file_url: string | null
          game_play_style: string | null
          game_slug: string | null
          grade_levels: string[]
          homepage_featured: boolean
          id: string
          is_published: boolean
          item_type: Database["public"]["Enums"]["edu_hub_item_type"]
          library_pin_order: number
          library_pinned: boolean
          owner_staff_id: string
          preview_video_url: string | null
          quest_min_score: number | null
          sort_order: number
          subject: string | null
          tags: string[]
          thumbnail_url: string | null
          title: string
          tracked_game: boolean
          updated_at: string
          view_count: number
          youtube_id: string | null
        }
        ComputedFields: never
        Insert: {
          bgm_preset?: string | null
          bgm_url?: string | null
          blueprint_id?: string | null
          blueprint_json?: Json | null
          body_html?: string | null
          build_updated_at?: string | null
          build_version?: string | null
          category_id: string
          character_animation_config?: Json | null
          character_attribution_required?: boolean
          character_color_config?: Json | null
          character_credits_text?: string | null
          character_frame_count?: number | null
          character_frame_h?: number | null
          character_frame_w?: number | null
          character_license_summary?: string[] | null
          character_sheet_id?: string | null
          character_sheet_url?: string | null
          character_sheet_url_p2?: string | null
          character_source_url?: string | null
          corner_badge?: string | null
          created_at?: string
          description?: string | null
          download_count?: number
          external_url?: string | null
          file_mime?: string | null
          file_name?: string | null
          file_size?: number | null
          file_url?: string | null
          game_play_style?: string | null
          game_slug?: string | null
          grade_levels?: string[]
          homepage_featured?: boolean
          id?: string
          is_published?: boolean
          item_type: Database["public"]["Enums"]["edu_hub_item_type"]
          library_pin_order?: number
          library_pinned?: boolean
          owner_staff_id: string
          preview_video_url?: string | null
          quest_min_score?: number | null
          sort_order?: number
          subject?: string | null
          tags?: string[]
          thumbnail_url?: string | null
          title: string
          tracked_game?: boolean
          updated_at?: string
          view_count?: number
          youtube_id?: string | null
        }
        Update: {
          bgm_preset?: string | null
          bgm_url?: string | null
          blueprint_id?: string | null
          blueprint_json?: Json | null
          body_html?: string | null
          build_updated_at?: string | null
          build_version?: string | null
          category_id?: string
          character_animation_config?: Json | null
          character_attribution_required?: boolean
          character_color_config?: Json | null
          character_credits_text?: string | null
          character_frame_count?: number | null
          character_frame_h?: number | null
          character_frame_w?: number | null
          character_license_summary?: string[] | null
          character_sheet_id?: string | null
          character_sheet_url?: string | null
          character_sheet_url_p2?: string | null
          character_source_url?: string | null
          corner_badge?: string | null
          created_at?: string
          description?: string | null
          download_count?: number
          external_url?: string | null
          file_mime?: string | null
          file_name?: string | null
          file_size?: number | null
          file_url?: string | null
          game_play_style?: string | null
          game_slug?: string | null
          grade_levels?: string[]
          homepage_featured?: boolean
          id?: string
          is_published?: boolean
          item_type?: Database["public"]["Enums"]["edu_hub_item_type"]
          library_pin_order?: number
          library_pinned?: boolean
          owner_staff_id?: string
          preview_video_url?: string | null
          quest_min_score?: number | null
          sort_order?: number
          subject?: string | null
          tags?: string[]
          thumbnail_url?: string | null
          title?: string
          tracked_game?: boolean
          updated_at?: string
          view_count?: number
          youtube_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "educational_hub_items_blueprint_id_fkey"
            columns: ["blueprint_id"]
            isOneToOne: false
            referencedRelation: "game_blueprints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "educational_hub_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "educational_hub_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "educational_hub_items_character_sheet_id_fkey"
            columns: ["character_sheet_id"]
            isOneToOne: false
            referencedRelation: "game_character_sheets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "educational_hub_items_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "educational_hub_items_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      educational_hub_profiles: {
        Row: {
          accent_color: string | null
          banner_url: string | null
          created_at: string
          external_url: string | null
          hub_bio: string | null
          is_hub_active: boolean
          lesson_favorites: NonNullable<Json>
          staff_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string | null
          banner_url?: string | null
          created_at?: string
          external_url?: string | null
          hub_bio?: string | null
          is_hub_active?: boolean
          lesson_favorites?: NonNullable<Json>
          staff_id: string
          updated_at?: string
        }
        Update: {
          accent_color?: string | null
          banner_url?: string | null
          created_at?: string
          external_url?: string | null
          hub_bio?: string | null
          is_hub_active?: boolean
          lesson_favorites?: NonNullable<Json>
          staff_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "educational_hub_profiles_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: true
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "educational_hub_profiles_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: true
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      egg_collections: {
        Row: {
          collected_date: string
          cracked_eggs: number
          created_at: string
          created_by: string | null
          good_eggs: number
          id: string
          note: string | null
          period: string
          recorder_administrator_id: string | null
          recorder_name: string
          recorder_staff_id: string | null
          spoiled_eggs: number
          total_eggs: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collected_date?: string
          cracked_eggs?: number
          created_at?: string
          created_by?: string | null
          good_eggs?: number
          id?: string
          note?: string | null
          period?: string
          recorder_administrator_id?: string | null
          recorder_name: string
          recorder_staff_id?: string | null
          spoiled_eggs?: number
          total_eggs?: never
          updated_at?: string
        }
        Update: {
          collected_date?: string
          cracked_eggs?: number
          created_at?: string
          created_by?: string | null
          good_eggs?: number
          id?: string
          note?: string | null
          period?: string
          recorder_administrator_id?: string | null
          recorder_name?: string
          recorder_staff_id?: string | null
          spoiled_eggs?: number
          total_eggs?: never
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "egg_collections_recorder_administrator_id_fkey"
            columns: ["recorder_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egg_collections_recorder_staff_id_fkey"
            columns: ["recorder_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egg_collections_recorder_staff_id_fkey"
            columns: ["recorder_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      egg_sales: {
        Row: {
          buyer_name: string | null
          created_at: string
          created_by: string | null
          eggs_count: number
          id: string
          note: string | null
          payment_method: string
          quantity: number
          recorder_administrator_id: string | null
          recorder_name: string
          recorder_staff_id: string | null
          sale_date: string
          total_amount: number
          unit_price: number
          unit_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_name?: string | null
          created_at?: string
          created_by?: string | null
          eggs_count: number
          id?: string
          note?: string | null
          payment_method?: string
          quantity: number
          recorder_administrator_id?: string | null
          recorder_name: string
          recorder_staff_id?: string | null
          sale_date?: string
          total_amount: number
          unit_price: number
          unit_type?: string
          updated_at?: string
        }
        Update: {
          buyer_name?: string | null
          created_at?: string
          created_by?: string | null
          eggs_count?: number
          id?: string
          note?: string | null
          payment_method?: string
          quantity?: number
          recorder_administrator_id?: string | null
          recorder_name?: string
          recorder_staff_id?: string | null
          sale_date?: string
          total_amount?: number
          unit_price?: number
          unit_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "egg_sales_recorder_administrator_id_fkey"
            columns: ["recorder_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egg_sales_recorder_staff_id_fkey"
            columns: ["recorder_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egg_sales_recorder_staff_id_fkey"
            columns: ["recorder_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      egg_settings: {
        Row: {
          eggs_per_tray: number
          flock_size: number
          id: string
          price_per_egg: number
          price_per_tray: number
          updated_at: string
          updated_by_administrator_id: string | null
          updated_by_name: string | null
          updated_by_staff_id: string | null
        }
        ComputedFields: never
        Insert: {
          eggs_per_tray?: number
          flock_size?: number
          id?: string
          price_per_egg?: number
          price_per_tray?: number
          updated_at?: string
          updated_by_administrator_id?: string | null
          updated_by_name?: string | null
          updated_by_staff_id?: string | null
        }
        Update: {
          eggs_per_tray?: number
          flock_size?: number
          id?: string
          price_per_egg?: number
          price_per_tray?: number
          updated_at?: string
          updated_by_administrator_id?: string | null
          updated_by_name?: string | null
          updated_by_staff_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "egg_settings_updated_by_administrator_id_fkey"
            columns: ["updated_by_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egg_settings_updated_by_staff_id_fkey"
            columns: ["updated_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egg_settings_updated_by_staff_id_fkey"
            columns: ["updated_by_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      email_subscribers: {
        Row: {
          email: string
          id: string
          is_active: boolean | null
          name: string | null
          subscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          is_active?: boolean | null
          name?: string | null
          subscribed_at?: string | null
        }
        Update: {
          email?: string
          id?: string
          is_active?: boolean | null
          name?: string | null
          subscribed_at?: string | null
        }
        Relationships: []
      }
      emergency_alerts: {
        Row: {
          body: string
          id: string
          line_sent_count: number | null
          push_sent_count: number | null
          sent_at: string
          sent_by: string | null
          severity: string
          target_audience: string
          target_class: string | null
          title: string
          total_targets: number | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          id?: string
          line_sent_count?: number | null
          push_sent_count?: number | null
          sent_at?: string
          sent_by?: string | null
          severity: string
          target_audience?: string
          target_class?: string | null
          title: string
          total_targets?: number | null
          url?: string | null
        }
        Update: {
          body?: string
          id?: string
          line_sent_count?: number | null
          push_sent_count?: number | null
          sent_at?: string
          sent_by?: string | null
          severity?: string
          target_audience?: string
          target_class?: string | null
          title?: string
          total_targets?: number | null
          url?: string | null
        }
        Relationships: []
      }
      english_quest_lessons: {
        Row: {
          id: string
          lesson_no: number
          sort_order: number
          title_th: string
          world_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          lesson_no: number
          sort_order?: number
          title_th: string
          world_id: string
        }
        Update: {
          id?: string
          lesson_no?: number
          sort_order?: number
          title_th?: string
          world_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "english_quest_lessons_world_id_fkey"
            columns: ["world_id"]
            isOneToOne: false
            referencedRelation: "english_quest_worlds"
            referencedColumns: ["id"]
          },
        ]
      }
      english_quest_progress: {
        Row: {
          current_world_id: string | null
          lesson_stars: NonNullable<Json>
          mascot_name: string | null
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          current_world_id?: string | null
          lesson_stars?: NonNullable<Json>
          mascot_name?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          current_world_id?: string | null
          lesson_stars?: NonNullable<Json>
          mascot_name?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "english_quest_progress_current_world_id_fkey"
            columns: ["current_world_id"]
            isOneToOne: false
            referencedRelation: "english_quest_worlds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "english_quest_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "english_quest_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "english_quest_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "english_quest_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      english_quest_words: {
        Row: {
          emoji: string | null
          example_en: string | null
          id: string
          lesson_id: string
          meaning_th: string
          part_of_speech: string | null
          sort_order: number
          word_en: string
        }
        ComputedFields: never
        Insert: {
          emoji?: string | null
          example_en?: string | null
          id?: string
          lesson_id: string
          meaning_th: string
          part_of_speech?: string | null
          sort_order?: number
          word_en: string
        }
        Update: {
          emoji?: string | null
          example_en?: string | null
          id?: string
          lesson_id?: string
          meaning_th?: string
          part_of_speech?: string | null
          sort_order?: number
          word_en?: string
        }
        Relationships: [
          {
            foreignKeyName: "english_quest_words_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "english_quest_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      english_quest_worlds: {
        Row: {
          color: string | null
          created_at: string
          icon_emoji: string | null
          id: string
          sort_order: number
          theme: string | null
          title_en: string
          title_th: string
          world_key: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          icon_emoji?: string | null
          id?: string
          sort_order?: number
          theme?: string | null
          title_en: string
          title_th: string
          world_key: string
        }
        Update: {
          color?: string | null
          created_at?: string
          icon_emoji?: string | null
          id?: string
          sort_order?: number
          theme?: string | null
          title_en?: string
          title_th?: string
          world_key?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          event_date: string
          event_time: string | null
          id: string
          image_url: string | null
          location: string | null
          status: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          event_date: string
          event_time?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          event_date?: string
          event_time?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      exam_questions: {
        Row: {
          accepted_answers: string[] | null
          answer: NonNullable<Json>
          bloom_level: string | null
          created_at: string
          difficulty: string
          explanation: string | null
          grade: string
          id: string
          indicator_code: string | null
          indicator_desc: string | null
          indicator_id: string | null
          media_image_url: string | null
          media_item_id: string | null
          media_title: string | null
          options: Json | null
          question_text: string
          question_type: string
          rubric: Json | null
          subject: string
          teacher_id: string | null
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_answers?: string[] | null
          answer: NonNullable<Json>
          bloom_level?: string | null
          created_at?: string
          difficulty?: string
          explanation?: string | null
          grade: string
          id?: string
          indicator_code?: string | null
          indicator_desc?: string | null
          indicator_id?: string | null
          media_image_url?: string | null
          media_item_id?: string | null
          media_title?: string | null
          options?: Json | null
          question_text: string
          question_type?: string
          rubric?: Json | null
          subject: string
          teacher_id?: string | null
          topic?: string | null
          updated_at?: string
        }
        Update: {
          accepted_answers?: string[] | null
          answer?: NonNullable<Json>
          bloom_level?: string | null
          created_at?: string
          difficulty?: string
          explanation?: string | null
          grade?: string
          id?: string
          indicator_code?: string | null
          indicator_desc?: string | null
          indicator_id?: string | null
          media_image_url?: string | null
          media_item_id?: string | null
          media_title?: string | null
          options?: Json | null
          question_text?: string
          question_type?: string
          rubric?: Json | null
          subject?: string
          teacher_id?: string | null
          topic?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_questions_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "curriculum_indicators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_questions_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "educational_hub_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_questions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_questions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      exam_sets: {
        Row: {
          created_at: string
          grade: string
          id: string
          is_active: boolean
          pass_threshold_pct: number
          pin_code: string | null
          questions: NonNullable<Json>
          subject: string
          teacher_id: string | null
          time_limit_minutes: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grade: string
          id?: string
          is_active?: boolean
          pass_threshold_pct?: number
          pin_code?: string | null
          questions?: NonNullable<Json>
          subject: string
          teacher_id?: string | null
          time_limit_minutes?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          grade?: string
          id?: string
          is_active?: boolean
          pass_threshold_pct?: number
          pin_code?: string | null
          questions?: NonNullable<Json>
          subject?: string
          teacher_id?: string | null
          time_limit_minutes?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_sets_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_sets_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      exam_submissions: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          exam_set_id: string
          graded_by: string | null
          id: string
          max_score: number
          omr_scanned_image_url: string | null
          passed: boolean
          percentage: number
          review_status: string
          rubric_scores: Json | null
          score: number
          student_class: string
          student_id: string | null
          student_name: string
          student_no: number | null
          submission_mode: string
          teacher_feedback: string | null
          time_used_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          exam_set_id: string
          graded_by?: string | null
          id?: string
          max_score?: number
          omr_scanned_image_url?: string | null
          passed?: boolean
          percentage?: number
          review_status?: string
          rubric_scores?: Json | null
          score?: number
          student_class: string
          student_id?: string | null
          student_name: string
          student_no?: number | null
          submission_mode?: string
          teacher_feedback?: string | null
          time_used_seconds?: number | null
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          exam_set_id?: string
          graded_by?: string | null
          id?: string
          max_score?: number
          omr_scanned_image_url?: string | null
          passed?: boolean
          percentage?: number
          review_status?: string
          rubric_scores?: Json | null
          score?: number
          student_class?: string
          student_id?: string | null
          student_name?: string
          student_no?: number | null
          submission_mode?: string
          teacher_feedback?: string | null
          time_used_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_submissions_exam_set_id_fkey"
            columns: ["exam_set_id"]
            isOneToOne: false
            referencedRelation: "exam_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_submissions_graded_by_fkey"
            columns: ["graded_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_submissions_graded_by_fkey"
            columns: ["graded_by"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "exam_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "exam_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "exam_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      facebook_feed_config: {
        Row: {
          access_token: string
          created_at: string
          enabled: boolean
          id: string
          last_error: string | null
          last_fetched_at: string | null
          last_status: string | null
          page_id: string
          page_name: string | null
          page_url: string | null
          posts_count: number
          refresh_interval_hours: number
          sync_to_news: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          enabled?: boolean
          id?: string
          last_error?: string | null
          last_fetched_at?: string | null
          last_status?: string | null
          page_id: string
          page_name?: string | null
          page_url?: string | null
          posts_count?: number
          refresh_interval_hours?: number
          sync_to_news?: boolean
          updated_at?: string
        }
        Update: {
          access_token?: string
          created_at?: string
          enabled?: boolean
          id?: string
          last_error?: string | null
          last_fetched_at?: string | null
          last_status?: string | null
          page_id?: string
          page_name?: string | null
          page_url?: string | null
          posts_count?: number
          refresh_interval_hours?: number
          sync_to_news?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      facebook_posts: {
        Row: {
          attachments: Json | null
          created_time: string
          fetched_at: string
          full_picture: string | null
          id: string
          message: string | null
          news_synced: boolean
          permalink_url: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          created_time: string
          fetched_at?: string
          full_picture?: string | null
          id: string
          message?: string | null
          news_synced?: boolean
          permalink_url: string
        }
        Update: {
          attachments?: Json | null
          created_time?: string
          fetched_at?: string
          full_picture?: string | null
          id?: string
          message?: string | null
          news_synced?: boolean
          permalink_url?: string
        }
        Relationships: []
      }
      facilities: {
        Row: {
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          order_position: number | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          order_position?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          order_position?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      faq: {
        Row: {
          answer: string
          created_at: string | null
          id: string
          is_active: boolean | null
          order_position: number | null
          question: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          order_position?: number | null
          question: string
          updated_at?: string | null
        }
        Update: {
          answer?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          order_position?: number | null
          question?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      gallery_albums: {
        Row: {
          category: string | null
          cover_image_url: string | null
          created_at: string
          description: string | null
          id: string
          is_published: boolean | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean | null
          name: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      gallery_photos: {
        Row: {
          album_id: string
          caption: string | null
          created_at: string
          id: string
          image_url: string
          sort_order: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          album_id: string
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          album_id?: string
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gallery_photos_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "gallery_albums"
            referencedColumns: ["id"]
          },
        ]
      }
      game_achievements_catalog: {
        Row: {
          code: string
          created_at: string
          description_th: string | null
          game_slug: string | null
          icon: string | null
          id: string
          sort_order: number
          subject_key: string | null
          threshold_kind: string
          threshold_value: number | null
          tier: string
          title_th: string
          xp_bonus: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description_th?: string | null
          game_slug?: string | null
          icon?: string | null
          id?: string
          sort_order?: number
          subject_key?: string | null
          threshold_kind: string
          threshold_value?: number | null
          tier?: string
          title_th: string
          xp_bonus?: number
        }
        Update: {
          code?: string
          created_at?: string
          description_th?: string | null
          game_slug?: string | null
          icon?: string | null
          id?: string
          sort_order?: number
          subject_key?: string | null
          threshold_kind?: string
          threshold_value?: number | null
          tier?: string
          title_th?: string
          xp_bonus?: number
        }
        Relationships: []
      }
      game_bgm_tracks: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          storage_path: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          storage_path: string
          title: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          storage_path?: string
          title?: string
          url?: string
        }
        Relationships: []
      }
      game_blueprints: {
        Row: {
          blueprint: NonNullable<Json>
          created_at: string
          engine: string
          id: string
          owner_staff_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blueprint: NonNullable<Json>
          created_at?: string
          engine?: string
          id?: string
          owner_staff_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          blueprint?: NonNullable<Json>
          created_at?: string
          engine?: string
          id?: string
          owner_staff_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_blueprints_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_blueprints_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      game_character_sheets: {
        Row: {
          animation_config: Json | null
          attribution_required: boolean
          color_config: Json | null
          created_at: string
          created_by: string | null
          credits_filename: string | null
          credits_text: string | null
          frame_count: number
          frame_height: number
          frame_width: number
          id: string
          imported_at: string | null
          license_summary: string[]
          notes: string | null
          preview_url: string | null
          sheet_url: string
          sheet_url_p2: string | null
          slug: string | null
          source_json: Json | null
          source_json_filename: string | null
          source_kind: string
          source_url: string | null
          storage_path: string
          storage_path_p2: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          animation_config?: Json | null
          attribution_required?: boolean
          color_config?: Json | null
          created_at?: string
          created_by?: string | null
          credits_filename?: string | null
          credits_text?: string | null
          frame_count?: number
          frame_height?: number
          frame_width?: number
          id?: string
          imported_at?: string | null
          license_summary?: string[]
          notes?: string | null
          preview_url?: string | null
          sheet_url: string
          sheet_url_p2?: string | null
          slug?: string | null
          source_json?: Json | null
          source_json_filename?: string | null
          source_kind?: string
          source_url?: string | null
          storage_path: string
          storage_path_p2?: string | null
          title: string
        }
        Update: {
          animation_config?: Json | null
          attribution_required?: boolean
          color_config?: Json | null
          created_at?: string
          created_by?: string | null
          credits_filename?: string | null
          credits_text?: string | null
          frame_count?: number
          frame_height?: number
          frame_width?: number
          id?: string
          imported_at?: string | null
          license_summary?: string[]
          notes?: string | null
          preview_url?: string | null
          sheet_url?: string
          sheet_url_p2?: string | null
          slug?: string | null
          source_json?: Json | null
          source_json_filename?: string | null
          source_kind?: string
          source_url?: string | null
          storage_path?: string
          storage_path_p2?: string | null
          title?: string
        }
        Relationships: []
      }
      game_docs: {
        Row: {
          created_at: string
          features: string[]
          game_format: string | null
          id: string
          item_id: string
          notes: string | null
          owner_staff_id: string
          updated_at: string
          updated_by: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          features?: string[]
          game_format?: string | null
          id?: string
          item_id: string
          notes?: string | null
          owner_staff_id: string
          updated_at?: string
          updated_by?: string | null
          version?: string | null
        }
        Update: {
          created_at?: string
          features?: string[]
          game_format?: string | null
          id?: string
          item_id?: string
          notes?: string | null
          owner_staff_id?: string
          updated_at?: string
          updated_by?: string | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_docs_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "educational_hub_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_docs_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_docs_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      game_research_studies: {
        Row: {
          class_name: string
          consent_confirmed: boolean
          created_at: string
          edu_hub_item_id: string | null
          game_mode: string
          game_slug: string
          id: string
          is_active: boolean
          max_rounds_per_day: number
          owner_staff_id: string
          posttest_end: string
          posttest_start: string
          pretest_end: string
          pretest_start: string
          show_on_homepage: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_name: string
          consent_confirmed?: boolean
          created_at?: string
          edu_hub_item_id?: string | null
          game_mode: string
          game_slug: string
          id?: string
          is_active?: boolean
          max_rounds_per_day?: number
          owner_staff_id: string
          posttest_end: string
          posttest_start: string
          pretest_end: string
          pretest_start: string
          show_on_homepage?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          class_name?: string
          consent_confirmed?: boolean
          created_at?: string
          edu_hub_item_id?: string | null
          game_mode?: string
          game_slug?: string
          id?: string
          is_active?: boolean
          max_rounds_per_day?: number
          owner_staff_id?: string
          posttest_end?: string
          posttest_start?: string
          pretest_end?: string
          pretest_start?: string
          show_on_homepage?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_research_studies_edu_hub_item_id_fkey"
            columns: ["edu_hub_item_id"]
            isOneToOne: false
            referencedRelation: "educational_hub_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_research_studies_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_research_studies_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      game_score_baseline: {
        Row: {
          game_slug: string
          median_score: number | null
          p75_score: number | null
          p90_score: number | null
          sample_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          game_slug: string
          median_score?: number | null
          p75_score?: number | null
          p90_score?: number | null
          sample_count?: number
          updated_at?: string
        }
        Update: {
          game_slug?: string
          median_score?: number | null
          p75_score?: number | null
          p90_score?: number | null
          sample_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      game_sessions: {
        Row: {
          academic_year: string | null
          created_at: string
          duration_sec: number | null
          edu_hub_item_id: string | null
          game_slug: string
          id: string
          metadata: NonNullable<Json>
          mode: string | null
          pushed_to_score_record_id: string | null
          research_study_id: string | null
          score: number
          semester: string | null
          student_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          created_at?: string
          duration_sec?: number | null
          edu_hub_item_id?: string | null
          game_slug: string
          id?: string
          metadata?: NonNullable<Json>
          mode?: string | null
          pushed_to_score_record_id?: string | null
          research_study_id?: string | null
          score: number
          semester?: string | null
          student_id: string
          xp_earned?: number
        }
        Update: {
          academic_year?: string | null
          created_at?: string
          duration_sec?: number | null
          edu_hub_item_id?: string | null
          game_slug?: string
          id?: string
          metadata?: NonNullable<Json>
          mode?: string | null
          pushed_to_score_record_id?: string | null
          research_study_id?: string | null
          score?: number
          semester?: string | null
          student_id?: string
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_sessions_edu_hub_item_id_fkey"
            columns: ["edu_hub_item_id"]
            isOneToOne: false
            referencedRelation: "educational_hub_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_pushed_to_score_record_id_fkey"
            columns: ["pushed_to_score_record_id"]
            isOneToOne: false
            referencedRelation: "score_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_research_study_id_fkey"
            columns: ["research_study_id"]
            isOneToOne: false
            referencedRelation: "game_research_studies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      game_student_achievements: {
        Row: {
          achievement_id: string
          id: string
          session_id: string | null
          student_id: string
          unlocked_at: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          session_id?: string | null
          student_id: string
          unlocked_at?: string
        }
        Update: {
          achievement_id?: string
          id?: string
          session_id?: string | null
          student_id?: string
          unlocked_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_student_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "game_achievements_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_student_achievements_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_student_achievements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_student_achievements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_student_achievements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_student_achievements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      grade_data: {
        Row: {
          boys: number | null
          created_at: string | null
          girls: number | null
          id: string
          is_active: boolean | null
          level: string
          order_position: number | null
          rooms: number | null
          students: number | null
        }
        ComputedFields: never
        Insert: {
          boys?: number | null
          created_at?: string | null
          girls?: number | null
          id?: string
          is_active?: boolean | null
          level: string
          order_position?: number | null
          rooms?: number | null
          students?: number | null
        }
        Update: {
          boys?: number | null
          created_at?: string | null
          girls?: number | null
          id?: string
          is_active?: boolean | null
          level?: string
          order_position?: number | null
          rooms?: number | null
          students?: number | null
        }
        Relationships: []
      }
      hero_slides: {
        Row: {
          created_at: string | null
          id: string
          image_fit: string
          image_url: string
          is_active: boolean | null
          link_url: string | null
          order_position: number | null
          subtitle: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          image_fit?: string
          image_url: string
          is_active?: boolean | null
          link_url?: string | null
          order_position?: number | null
          subtitle?: string | null
          title?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          image_fit?: string
          image_url?: string
          is_active?: boolean | null
          link_url?: string | null
          order_position?: number | null
          subtitle?: string | null
          title?: string | null
        }
        Relationships: []
      }
      ics_forms: {
        Row: {
          approved_at: string | null
          content: NonNullable<Json>
          created_at: string | null
          fiscal_year: number
          form_type: string
          id: string
          prepared_at: string | null
          prepared_by: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          content?: NonNullable<Json>
          created_at?: string | null
          fiscal_year: number
          form_type: string
          id?: string
          prepared_at?: string | null
          prepared_by?: string | null
          status?: string
          title: string
        }
        Update: {
          approved_at?: string | null
          content?: NonNullable<Json>
          created_at?: string | null
          fiscal_year?: number
          form_type?: string
          id?: string
          prepared_at?: string | null
          prepared_by?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      incoming_letters: {
        Row: {
          assigned_to: string | null
          attachment_url: string | null
          created_at: string | null
          due_date: string | null
          id: string
          letter_number: string | null
          notes: string | null
          priority: string | null
          received_date: string
          sender: string | null
          status: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          attachment_url?: string | null
          created_at?: string | null
          due_date?: string | null
          id?: string
          letter_number?: string | null
          notes?: string | null
          priority?: string | null
          received_date: string
          sender?: string | null
          status?: string | null
          subject: string
        }
        Update: {
          assigned_to?: string | null
          attachment_url?: string | null
          created_at?: string | null
          due_date?: string | null
          id?: string
          letter_number?: string | null
          notes?: string | null
          priority?: string | null
          received_date?: string
          sender?: string | null
          status?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "incoming_letters_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incoming_letters_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      indicator_games: {
        Row: {
          created_at: string
          edu_hub_item_id: string
          indicator_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edu_hub_item_id: string
          indicator_id: string
        }
        Update: {
          created_at?: string
          edu_hub_item_id?: string
          indicator_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "indicator_games_edu_hub_item_id_fkey"
            columns: ["edu_hub_item_id"]
            isOneToOne: false
            referencedRelation: "educational_hub_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "indicator_games_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "curriculum_indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      indicator_lesson_plans: {
        Row: {
          created_at: string
          indicator_id: string
          lesson_plan_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          indicator_id: string
          lesson_plan_id: string
        }
        Update: {
          created_at?: string
          indicator_id?: string
          lesson_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "indicator_lesson_plans_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "curriculum_indicators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "indicator_lesson_plans_lesson_plan_id_fkey"
            columns: ["lesson_plan_id"]
            isOneToOne: false
            referencedRelation: "lesson_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      integrated_plan_pin_settings: {
        Row: {
          failed_attempts: number
          locked_until: string | null
          owner_staff_id: string
          pin_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          failed_attempts?: number
          locked_until?: string | null
          owner_staff_id: string
          pin_hash: string
          updated_at?: string
        }
        Update: {
          failed_attempts?: number
          locked_until?: string | null
          owner_staff_id?: string
          pin_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrated_plan_pin_settings_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: true
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrated_plan_pin_settings_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: true
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      integrated_plan_topic_indicators: {
        Row: {
          indicator_id: string
          topic_id: string
        }
        ComputedFields: never
        Insert: {
          indicator_id: string
          topic_id: string
        }
        Update: {
          indicator_id?: string
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrated_plan_topic_indicators_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "curriculum_indicators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrated_plan_topic_indicators_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "integrated_plan_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      integrated_plan_topics: {
        Row: {
          created_at: string
          essential_concept: string
          grade: string
          id: string
          is_custom: boolean
          keywords: string[]
          note: string | null
          owner_staff_id: string
          sort_order: number
          source_indicator_id: string | null
          status: string
          subject_key: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          essential_concept?: string
          grade?: string
          id?: string
          is_custom?: boolean
          keywords?: string[]
          note?: string | null
          owner_staff_id: string
          sort_order?: number
          source_indicator_id?: string | null
          status?: string
          subject_key: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          essential_concept?: string
          grade?: string
          id?: string
          is_custom?: boolean
          keywords?: string[]
          note?: string | null
          owner_staff_id?: string
          sort_order?: number
          source_indicator_id?: string | null
          status?: string
          subject_key?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrated_plan_topics_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrated_plan_topics_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "integrated_plan_topics_source_indicator_id_fkey"
            columns: ["source_indicator_id"]
            isOneToOne: false
            referencedRelation: "curriculum_indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      integrated_plan_unit_topics: {
        Row: {
          topic_id: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          topic_id: string
          unit_id: string
        }
        Update: {
          topic_id?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrated_plan_unit_topics_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "integrated_plan_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrated_plan_unit_topics_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "integrated_plan_units"
            referencedColumns: ["id"]
          },
        ]
      }
      integrated_plan_units: {
        Row: {
          created_at: string
          id: string
          note: string | null
          owner_staff_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          owner_staff_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          owner_staff_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrated_plan_units_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrated_plan_units_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      leave_balances: {
        Row: {
          academic_year: string
          created_at: string | null
          id: string
          personal_quota: number | null
          personal_used: number | null
          sick_quota: number | null
          sick_used: number | null
          staff_id: string | null
          vacation_quota: number | null
          vacation_used: number | null
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          created_at?: string | null
          id?: string
          personal_quota?: number | null
          personal_used?: number | null
          sick_quota?: number | null
          sick_used?: number | null
          staff_id?: string | null
          vacation_quota?: number | null
          vacation_used?: number | null
        }
        Update: {
          academic_year?: string
          created_at?: string | null
          id?: string
          personal_quota?: number | null
          personal_used?: number | null
          sick_quota?: number | null
          sick_used?: number | null
          staff_id?: string | null
          vacation_quota?: number | null
          vacation_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_balances_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          attachment_url: string | null
          created_at: string | null
          days: number
          end_date: string
          id: string
          leave_type: string
          notes: string | null
          reason: string | null
          staff_id: string | null
          start_date: string
          status: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          attachment_url?: string | null
          created_at?: string | null
          days?: number
          end_date: string
          id?: string
          leave_type: string
          notes?: string | null
          reason?: string | null
          staff_id?: string | null
          start_date: string
          status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          attachment_url?: string | null
          created_at?: string | null
          days?: number
          end_date?: string
          id?: string
          leave_type?: string
          notes?: string | null
          reason?: string | null
          staff_id?: string | null
          start_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      lesson_pack_items: {
        Row: {
          created_at: string
          edu_hub_item_id: string
          id: string
          pack_id: string
          role: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edu_hub_item_id: string
          id?: string
          pack_id: string
          role: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          edu_hub_item_id?: string
          id?: string
          pack_id?: string
          role?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_pack_items_edu_hub_item_id_fkey"
            columns: ["edu_hub_item_id"]
            isOneToOne: false
            referencedRelation: "educational_hub_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_pack_items_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: false
            referencedRelation: "lesson_packs"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_packs: {
        Row: {
          created_at: string
          description: string | null
          grade_levels: string[]
          id: string
          is_published: boolean
          owner_staff_id: string | null
          pack_key: string
          phase_tag: string | null
          sort_order: number
          subject: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          grade_levels?: string[]
          id?: string
          is_published?: boolean
          owner_staff_id?: string | null
          pack_key: string
          phase_tag?: string | null
          sort_order?: number
          subject?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          grade_levels?: string[]
          id?: string
          is_published?: boolean
          owner_staff_id?: string | null
          pack_key?: string
          phase_tag?: string | null
          sort_order?: number
          subject?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_packs_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_packs_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      lesson_plans: {
        Row: {
          academic_year: string
          activities: string | null
          created_at: string | null
          duration_hours: number | null
          evaluation: string | null
          file_url: string | null
          grade: string
          id: string
          materials: string | null
          objectives: string | null
          pack_id: string | null
          semester: number | null
          staff_id: string | null
          status: string | null
          subject: string
          unit_title: string
          week_number: number | null
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          activities?: string | null
          created_at?: string | null
          duration_hours?: number | null
          evaluation?: string | null
          file_url?: string | null
          grade: string
          id?: string
          materials?: string | null
          objectives?: string | null
          pack_id?: string | null
          semester?: number | null
          staff_id?: string | null
          status?: string | null
          subject: string
          unit_title: string
          week_number?: number | null
        }
        Update: {
          academic_year?: string
          activities?: string | null
          created_at?: string | null
          duration_hours?: number | null
          evaluation?: string | null
          file_url?: string | null
          grade?: string
          id?: string
          materials?: string | null
          objectives?: string | null
          pack_id?: string | null
          semester?: number | null
          staff_id?: string | null
          status?: string | null
          subject?: string
          unit_title?: string
          week_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_plans_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: false
            referencedRelation: "lesson_packs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_plans_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_plans_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      letter_tracking_logs: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_at: string | null
          entity_id: string
          entity_type: string
          from_status: string | null
          id: string
          note: string | null
          to_status: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string | null
          entity_id: string
          entity_type: string
          from_status?: string | null
          id?: string
          note?: string | null
          to_status: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          from_status?: string | null
          id?: string
          note?: string | null
          to_status?: string
        }
        Relationships: []
      }
      line_message_logs: {
        Row: {
          created_at: string
          direction: string
          error: string | null
          id: string
          line_user_id: string | null
          message_type: string | null
          payload: Json | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction: string
          error?: string | null
          id?: string
          line_user_id?: string | null
          message_type?: string | null
          payload?: Json | null
          status?: string | null
        }
        Update: {
          created_at?: string
          direction?: string
          error?: string | null
          id?: string
          line_user_id?: string | null
          message_type?: string | null
          payload?: Json | null
          status?: string | null
        }
        Relationships: []
      }
      line_user_links: {
        Row: {
          display_name: string | null
          followed_at: string
          id: string
          is_followed: boolean
          language: string | null
          line_user_id: string
          linked_at: string | null
          picture_url: string | null
          unfollowed_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          display_name?: string | null
          followed_at?: string
          id?: string
          is_followed?: boolean
          language?: string | null
          line_user_id: string
          linked_at?: string | null
          picture_url?: string | null
          unfollowed_at?: string | null
          user_id?: string | null
        }
        Update: {
          display_name?: string | null
          followed_at?: string
          id?: string
          is_followed?: boolean
          language?: string | null
          line_user_id?: string
          linked_at?: string | null
          picture_url?: string | null
          unfollowed_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      meetings: {
        Row: {
          agendas: string[] | null
          attendees: string[] | null
          created_at: string | null
          decisions: string | null
          id: string
          location: string | null
          meeting_date: string
          meeting_time: string | null
          minutes_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          agendas?: string[] | null
          attendees?: string[] | null
          created_at?: string | null
          decisions?: string | null
          id?: string
          location?: string | null
          meeting_date: string
          meeting_time?: string | null
          minutes_url?: string | null
          title: string
        }
        Update: {
          agendas?: string[] | null
          attendees?: string[] | null
          created_at?: string | null
          decisions?: string | null
          id?: string
          location?: string | null
          meeting_date?: string
          meeting_time?: string | null
          minutes_url?: string | null
          title?: string
        }
        Relationships: []
      }
      milestones: {
        Row: {
          created_at: string | null
          event: string
          id: string
          is_active: boolean | null
          order_position: number | null
          updated_at: string | null
          year: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          event: string
          id?: string
          is_active?: boolean | null
          order_position?: number | null
          updated_at?: string | null
          year: string
        }
        Update: {
          created_at?: string | null
          event?: string
          id?: string
          is_active?: boolean | null
          order_position?: number | null
          updated_at?: string | null
          year?: string
        }
        Relationships: []
      }
      multiply_race_mastery: {
        Row: {
          badge_level: number
          correct_count: number
          fastest_avg_ms: number | null
          last_practiced_at: string
          student_id: string
          table_num: number
          wrong_count: number
        }
        ComputedFields: never
        Insert: {
          badge_level?: number
          correct_count?: number
          fastest_avg_ms?: number | null
          last_practiced_at?: string
          student_id: string
          table_num: number
          wrong_count?: number
        }
        Update: {
          badge_level?: number
          correct_count?: number
          fastest_avg_ms?: number | null
          last_practiced_at?: string
          student_id?: string
          table_num?: number
          wrong_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "multiply_race_mastery_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "multiply_race_mastery_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "multiply_race_mastery_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "multiply_race_mastery_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      news: {
        Row: {
          category: string
          content: string
          cover_image_url: string | null
          created_at: string
          excerpt: string | null
          external_links: Json | null
          id: string
          image_url: string | null
          is_pinned: boolean | null
          published: boolean
          published_at: string | null
          show_in_ticker: boolean
          sort_order: number | null
          source: string | null
          source_fb_post_id: string | null
          ticker_order: number | null
          title: string
          updated_at: string
          views: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          content: string
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          external_links?: Json | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean | null
          published?: boolean
          published_at?: string | null
          show_in_ticker?: boolean
          sort_order?: number | null
          source?: string | null
          source_fb_post_id?: string | null
          ticker_order?: number | null
          title: string
          updated_at?: string
          views?: number | null
        }
        Update: {
          category?: string
          content?: string
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          external_links?: Json | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean | null
          published?: boolean
          published_at?: string | null
          show_in_ticker?: boolean
          sort_order?: number | null
          source?: string | null
          source_fb_post_id?: string | null
          ticker_order?: number | null
          title?: string
          updated_at?: string
          views?: number | null
        }
        Relationships: []
      }
      news_categories: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: []
      }
      obec_grade_subjects: {
        Row: {
          academic_year: string
          created_at: string
          credit_hours: number
          credit_units: number
          display_order: number
          formative_weight: number
          grade_level: string
          id: string
          is_active: boolean
          passing_score: number
          subject_code: string
          subject_group: string
          subject_name: string
          subject_type: string
          summative_weight: number
          teacher_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          created_at?: string
          credit_hours?: number
          credit_units?: number
          display_order?: number
          formative_weight?: number
          grade_level: string
          id?: string
          is_active?: boolean
          passing_score?: number
          subject_code: string
          subject_group: string
          subject_name: string
          subject_type?: string
          summative_weight?: number
          teacher_name?: string | null
          updated_at?: string
        }
        Update: {
          academic_year?: string
          created_at?: string
          credit_hours?: number
          credit_units?: number
          display_order?: number
          formative_weight?: number
          grade_level?: string
          id?: string
          is_active?: boolean
          passing_score?: number
          subject_code?: string
          subject_group?: string
          subject_name?: string
          subject_type?: string
          summative_weight?: number
          teacher_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      online_match_participants: {
        Row: {
          correct: number
          is_winner: boolean
          match_id: string
          rank: number
          rounds_won: number | null
          score: number
          session_id: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          correct?: number
          is_winner?: boolean
          match_id: string
          rank?: number
          rounds_won?: number | null
          score?: number
          session_id?: string | null
          student_id: string
        }
        Update: {
          correct?: number
          is_winner?: boolean
          match_id?: string
          rank?: number
          rounds_won?: number | null
          score?: number
          session_id?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "online_match_participants_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "online_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "online_match_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "online_match_participants_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "online_match_participants_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "online_match_participants_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "online_match_participants_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      online_matches: {
        Row: {
          created_at: string
          finished_at: string
          game_slug: string
          id: string
          is_decisive: boolean
          is_tournament: boolean
          player_count: number
          room_code: string
          score_spread: number
          source: string
          started_at: string
          top_score: number
          winner_student_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          finished_at: string
          game_slug: string
          id?: string
          is_decisive?: boolean
          is_tournament?: boolean
          player_count?: number
          room_code: string
          score_spread?: number
          source?: string
          started_at: string
          top_score?: number
          winner_student_id?: string | null
        }
        Update: {
          created_at?: string
          finished_at?: string
          game_slug?: string
          id?: string
          is_decisive?: boolean
          is_tournament?: boolean
          player_count?: number
          room_code?: string
          score_spread?: number
          source?: string
          started_at?: string
          top_score?: number
          winner_student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "online_matches_winner_student_id_fkey"
            columns: ["winner_student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "online_matches_winner_student_id_fkey"
            columns: ["winner_student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "online_matches_winner_student_id_fkey"
            columns: ["winner_student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "online_matches_winner_student_id_fkey"
            columns: ["winner_student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      orders_announcements: {
        Row: {
          attachment_url: string | null
          content: string | null
          created_at: string | null
          doc_date: string
          doc_number: string | null
          doc_type: string
          id: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          content?: string | null
          created_at?: string | null
          doc_date: string
          doc_number?: string | null
          doc_type?: string
          id?: string
          subject: string
        }
        Update: {
          attachment_url?: string | null
          content?: string | null
          created_at?: string | null
          doc_date?: string
          doc_number?: string | null
          doc_type?: string
          id?: string
          subject?: string
        }
        Relationships: []
      }
      outgoing_letters: {
        Row: {
          attachment_url: string | null
          created_at: string | null
          id: string
          letter_number: string | null
          priority: string | null
          recipient: string | null
          sent_date: string
          status: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          created_at?: string | null
          id?: string
          letter_number?: string | null
          priority?: string | null
          recipient?: string | null
          sent_date: string
          status?: string | null
          subject: string
        }
        Update: {
          attachment_url?: string | null
          created_at?: string | null
          id?: string
          letter_number?: string | null
          priority?: string | null
          recipient?: string | null
          sent_date?: string
          status?: string | null
          subject?: string
        }
        Relationships: []
      }
      pa_assessments: {
        Row: {
          academic_year: string
          created_at: string | null
          director_rating: number | null
          id: string
          id_plan_url: string | null
          notes: string | null
          observation_count: number | null
          observation_target: number | null
          self_rating: number | null
          semester: number | null
          staff_id: string | null
          status: string | null
          training_hours: number | null
          training_target: number | null
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          created_at?: string | null
          director_rating?: number | null
          id?: string
          id_plan_url?: string | null
          notes?: string | null
          observation_count?: number | null
          observation_target?: number | null
          self_rating?: number | null
          semester?: number | null
          staff_id?: string | null
          status?: string | null
          training_hours?: number | null
          training_target?: number | null
        }
        Update: {
          academic_year?: string
          created_at?: string | null
          director_rating?: number | null
          id?: string
          id_plan_url?: string | null
          notes?: string | null
          observation_count?: number | null
          observation_target?: number | null
          self_rating?: number | null
          semester?: number | null
          staff_id?: string | null
          status?: string | null
          training_hours?: number | null
          training_target?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pa_assessments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pa_assessments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      page_views: {
        Row: {
          id: string
          page_path: string
          referrer: string | null
          session_id: string | null
          user_agent: string | null
          visited_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          page_path: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
          visited_at?: string | null
        }
        Update: {
          id?: string
          page_path?: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
          visited_at?: string | null
        }
        Relationships: []
      }
      parent_student_links: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          relation: string | null
          student_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          relation?: string | null
          student_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          relation?: string | null
          student_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_student_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "parent_student_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "parent_student_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_student_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      partners: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          link_url: string | null
          logo_url: string | null
          name: string
          order_position: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          link_url?: string | null
          logo_url?: string | null
          name: string
          order_position?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          link_url?: string | null
          logo_url?: string | null
          name?: string
          order_position?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      pdpa_consents: {
        Row: {
          granted: boolean
          granted_at: string
          id: string
          notes: string | null
          revoked_at: string | null
          scope: string
          source: string | null
          student_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          granted: boolean
          granted_at?: string
          id?: string
          notes?: string | null
          revoked_at?: string | null
          scope: string
          source?: string | null
          student_id?: string | null
          user_id?: string | null
        }
        Update: {
          granted?: boolean
          granted_at?: string
          id?: string
          notes?: string | null
          revoked_at?: string | null
          scope?: string
          source?: string | null
          student_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pdpa_consents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pdpa_consents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pdpa_consents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdpa_consents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      pdpa_erasure_requests: {
        Row: {
          created_at: string
          id: string
          reason: string | null
          requester_user_id: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          scope: string
          status: string
          target_student_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason?: string | null
          requester_user_id?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          scope: string
          status?: string
          target_student_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string | null
          requester_user_id?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          scope?: string
          status?: string
          target_student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pdpa_erasure_requests_target_student_id_fkey"
            columns: ["target_student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pdpa_erasure_requests_target_student_id_fkey"
            columns: ["target_student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pdpa_erasure_requests_target_student_id_fkey"
            columns: ["target_student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pdpa_erasure_requests_target_student_id_fkey"
            columns: ["target_student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      pet_catalog: {
        Row: {
          code: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          is_starter: boolean
          name_th: string
          price: number
          rarity: string
          sort_order: number
          species_th: string
          updated_at: string
          visual_key: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          is_starter?: boolean
          name_th: string
          price?: number
          rarity?: string
          sort_order?: number
          species_th: string
          updated_at?: string
          visual_key: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          is_starter?: boolean
          name_th?: string
          price?: number
          rarity?: string
          sort_order?: number
          species_th?: string
          updated_at?: string
          visual_key?: string
        }
        Relationships: []
      }
      pet_coin_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          id: string
          kind: string
          metadata: NonNullable<Json>
          source_key: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          id?: string
          kind: string
          metadata?: NonNullable<Json>
          source_key?: string | null
          student_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          source_key?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_coin_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pet_coin_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pet_coin_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_coin_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      pickup_log: {
        Row: {
          action: string
          id: string
          notes: string | null
          pickup_person_id: string | null
          pickup_person_name_snapshot: string
          pickup_person_relation_snapshot: string | null
          recorded_at: string
          recorded_by: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          id?: string
          notes?: string | null
          pickup_person_id?: string | null
          pickup_person_name_snapshot: string
          pickup_person_relation_snapshot?: string | null
          recorded_at?: string
          recorded_by?: string | null
          student_id: string
        }
        Update: {
          action?: string
          id?: string
          notes?: string | null
          pickup_person_id?: string | null
          pickup_person_name_snapshot?: string
          pickup_person_relation_snapshot?: string | null
          recorded_at?: string
          recorded_by?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pickup_log_pickup_person_id_fkey"
            columns: ["pickup_person_id"]
            isOneToOne: false
            referencedRelation: "pickup_persons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickup_log_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pickup_log_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pickup_log_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickup_log_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      pickup_persons: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          is_primary: boolean
          name: string
          national_id_last4: string | null
          notes: string | null
          phone: string | null
          photo_url: string | null
          relation: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_primary?: boolean
          name: string
          national_id_last4?: string | null
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          relation: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_primary?: boolean
          name?: string
          national_id_last4?: string | null
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          relation?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pickup_persons_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pickup_persons_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pickup_persons_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickup_persons_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      pixel_forest_balance_events: {
        Row: {
          chapter: number | null
          created_at: string
          event_type: string
          hero_class: string | null
          hero_level: number | null
          id: number
          metadata: NonNullable<Json>
          student_id: string
          value: number | null
          zone: string | null
        }
        ComputedFields: never
        Insert: {
          chapter?: number | null
          created_at?: string
          event_type: string
          hero_class?: string | null
          hero_level?: number | null
          id?: number
          metadata?: NonNullable<Json>
          student_id: string
          value?: number | null
          zone?: string | null
        }
        Update: {
          chapter?: number | null
          created_at?: string
          event_type?: string
          hero_class?: string | null
          hero_level?: number | null
          id?: number
          metadata?: NonNullable<Json>
          student_id?: string
          value?: number | null
          zone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pixel_forest_balance_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pixel_forest_balance_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pixel_forest_balance_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pixel_forest_balance_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      pixel_forest_economy_ledger: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          currency: string
          id: string
          idempotency_key: string
          metadata: NonNullable<Json>
          reason: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          currency: string
          id?: string
          idempotency_key: string
          metadata?: NonNullable<Json>
          reason: string
          student_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          currency?: string
          id?: string
          idempotency_key?: string
          metadata?: NonNullable<Json>
          reason?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pixel_forest_economy_ledger_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pixel_forest_economy_ledger_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pixel_forest_economy_ledger_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pixel_forest_economy_ledger_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      pixel_forest_rpg_profiles: {
        Row: {
          created_at: string
          current_chapter: number
          current_zone: string
          gems: number
          gold: number
          hero_class: string | null
          hero_level: number
          hero_xp: number
          last_played_at: string
          last_save_key: string | null
          save_state: NonNullable<Json>
          state_version: number
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_chapter?: number
          current_zone?: string
          gems?: number
          gold?: number
          hero_class?: string | null
          hero_level?: number
          hero_xp?: number
          last_played_at?: string
          last_save_key?: string | null
          save_state?: NonNullable<Json>
          state_version?: number
          student_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_chapter?: number
          current_zone?: string
          gems?: number
          gold?: number
          hero_class?: string | null
          hero_level?: number
          hero_xp?: number
          last_played_at?: string
          last_save_key?: string | null
          save_state?: NonNullable<Json>
          state_version?: number
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pixel_forest_rpg_profiles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pixel_forest_rpg_profiles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "pixel_forest_rpg_profiles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pixel_forest_rpg_profiles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      privilege_redemptions: {
        Row: {
          academic_year: string
          conduct_score_id: string | null
          id: string
          points_used: number
          privilege_id: string
          redeemed_at: string | null
          semester: string
          status: string
          student_id: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          conduct_score_id?: string | null
          id?: string
          points_used: number
          privilege_id: string
          redeemed_at?: string | null
          semester: string
          status?: string
          student_id: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          academic_year?: string
          conduct_score_id?: string | null
          id?: string
          points_used?: number
          privilege_id?: string
          redeemed_at?: string | null
          semester?: string
          status?: string
          student_id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "privilege_redemptions_conduct_score_id_fkey"
            columns: ["conduct_score_id"]
            isOneToOne: false
            referencedRelation: "conduct_scores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "privilege_redemptions_privilege_id_fkey"
            columns: ["privilege_id"]
            isOneToOne: false
            referencedRelation: "classroom_privileges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "privilege_redemptions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "privilege_redemptions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "privilege_redemptions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "privilege_redemptions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "privilege_redemptions_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "privilege_redemptions_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string
          endpoint: string
          failed_count: number
          id: string
          last_used_at: string | null
          p256dh: string
          topics: string[]
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth_key: string
          created_at?: string
          endpoint: string
          failed_count?: number
          id?: string
          last_used_at?: string | null
          p256dh: string
          topics?: string[]
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth_key?: string
          created_at?: string
          endpoint?: string
          failed_count?: number
          id?: string
          last_used_at?: string | null
          p256dh?: string
          topics?: string[]
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reading_logs: {
        Row: {
          academic_year: string | null
          book_author: string | null
          book_category: string
          book_title: string
          created_at: string
          id: string
          pages_read: number
          points_earned: number
          rating: number
          reading_date: string
          recorded_by: string | null
          recorded_by_staff_id: string | null
          semester: string | null
          status: string
          student_class: string | null
          student_id: string
          student_name: string
          summary_notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          book_author?: string | null
          book_category?: string
          book_title: string
          created_at?: string
          id?: string
          pages_read: number
          points_earned?: number
          rating?: number
          reading_date?: string
          recorded_by?: string | null
          recorded_by_staff_id?: string | null
          semester?: string | null
          status?: string
          student_class?: string | null
          student_id: string
          student_name: string
          summary_notes?: string | null
          updated_at?: string
        }
        Update: {
          academic_year?: string | null
          book_author?: string | null
          book_category?: string
          book_title?: string
          created_at?: string
          id?: string
          pages_read?: number
          points_earned?: number
          rating?: number
          reading_date?: string
          recorded_by?: string | null
          recorded_by_staff_id?: string | null
          semester?: string | null
          status?: string
          student_class?: string | null
          student_id?: string
          student_name?: string
          summary_notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_logs_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reading_logs_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "reading_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "reading_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "reading_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reading_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      reward_claims: {
        Row: {
          academic_year: string | null
          approved_by_administrator_id: string | null
          approved_by_staff_id: string | null
          balance_after: number | null
          claimed_at: string | null
          id: string
          points_used: number
          quantity: number
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reward_id: string
          reward_name: string
          semester: string | null
          status: Database["public"]["Enums"]["reward_claim_status"] | null
          student_id: string
          virtue_balance_after: number | null
          virtue_points_used: number
          waste_balance_after: number | null
          waste_points_used: number
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          approved_by_administrator_id?: string | null
          approved_by_staff_id?: string | null
          balance_after?: number | null
          claimed_at?: string | null
          id?: string
          points_used: number
          quantity?: number
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_id: string
          reward_name: string
          semester?: string | null
          status?: Database["public"]["Enums"]["reward_claim_status"] | null
          student_id: string
          virtue_balance_after?: number | null
          virtue_points_used?: number
          waste_balance_after?: number | null
          waste_points_used?: number
        }
        Update: {
          academic_year?: string | null
          approved_by_administrator_id?: string | null
          approved_by_staff_id?: string | null
          balance_after?: number | null
          claimed_at?: string | null
          id?: string
          points_used?: number
          quantity?: number
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_id?: string
          reward_name?: string
          semester?: string | null
          status?: Database["public"]["Enums"]["reward_claim_status"] | null
          student_id?: string
          virtue_balance_after?: number | null
          virtue_points_used?: number
          waste_balance_after?: number | null
          waste_points_used?: number
        }
        Relationships: [
          {
            foreignKeyName: "reward_claims_approved_by_administrator_id_fkey"
            columns: ["approved_by_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_claims_approved_by_staff_id_fkey"
            columns: ["approved_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_claims_approved_by_staff_id_fkey"
            columns: ["approved_by_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "reward_claims_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_claims_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "reward_claims_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "reward_claims_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_claims_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      rewards: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          order_position: number | null
          owner_administrator_id: string | null
          owner_staff_id: string | null
          points_cost: number
          stock: number | null
          updated_at: string | null
          virtue_points_cost: number
          waste_points_cost: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          order_position?: number | null
          owner_administrator_id?: string | null
          owner_staff_id?: string | null
          points_cost: number
          stock?: number | null
          updated_at?: string | null
          virtue_points_cost?: number
          waste_points_cost?: number
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          order_position?: number | null
          owner_administrator_id?: string | null
          owner_staff_id?: string | null
          points_cost?: number
          stock?: number | null
          updated_at?: string | null
          virtue_points_cost?: number
          waste_points_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "rewards_owner_administrator_id_fkey"
            columns: ["owner_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rewards_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rewards_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      sar_assessments: {
        Row: {
          academic_year: number
          assessor_name: string | null
          evidence_summary: string | null
          id: string
          indicator_id: string
          level: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year: number
          assessor_name?: string | null
          evidence_summary?: string | null
          id?: string
          indicator_id: string
          level?: number | null
          updated_at?: string | null
        }
        Update: {
          academic_year?: number
          assessor_name?: string | null
          evidence_summary?: string | null
          id?: string
          indicator_id?: string
          level?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sar_assessments_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "sar_indicators"
            referencedColumns: ["id"]
          },
        ]
      }
      sar_evidence_files: {
        Row: {
          assessment_id: string
          file_name: string | null
          file_url: string
          id: string
          uploaded_at: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          assessment_id: string
          file_name?: string | null
          file_url: string
          id?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          assessment_id?: string
          file_name?: string | null
          file_url?: string
          id?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sar_evidence_files_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "sar_assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      sar_indicators: {
        Row: {
          code: string | null
          created_at: string | null
          id: string
          name: string
          sort_order: number | null
          standard_id: string
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          id?: string
          name: string
          sort_order?: number | null
          standard_id: string
        }
        Update: {
          code?: string | null
          created_at?: string | null
          id?: string
          name?: string
          sort_order?: number | null
          standard_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sar_indicators_standard_id_fkey"
            columns: ["standard_id"]
            isOneToOne: false
            referencedRelation: "sar_standards"
            referencedColumns: ["id"]
          },
        ]
      }
      sar_standards: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: string
          name: string
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          sort_order?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      savings_backups: {
        Row: {
          backup_data: NonNullable<Json>
          backup_date: string
          created_at: string
          created_by: string
          id: string
          total_balance: number
          total_savers: number
        }
        ComputedFields: never
        Insert: {
          backup_data?: NonNullable<Json>
          backup_date?: string
          created_at?: string
          created_by?: string
          id?: string
          total_balance?: number
          total_savers?: number
        }
        Update: {
          backup_data?: NonNullable<Json>
          backup_date?: string
          created_at?: string
          created_by?: string
          id?: string
          total_balance?: number
          total_savers?: number
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          achieved_at: string | null
          category: string | null
          created_at: string
          icon: string
          id: string
          notes: string | null
          status: string
          student_id: string
          target_amount: number
          target_date: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          achieved_at?: string | null
          category?: string | null
          created_at?: string
          icon?: string
          id?: string
          notes?: string | null
          status?: string
          student_id: string
          target_amount: number
          target_date?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          achieved_at?: string | null
          category?: string | null
          created_at?: string
          icon?: string
          id?: string
          notes?: string | null
          status?: string
          student_id?: string
          target_amount?: number
          target_date?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_goals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "savings_goals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "savings_goals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "savings_goals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      savings_transactions: {
        Row: {
          academic_year: string | null
          amount: number
          balance_after: number | null
          created_at: string | null
          id: string
          notes: string | null
          recorded_by: string | null
          recorded_by_administrator_id: string | null
          recorded_by_staff_id: string | null
          semester: string | null
          student_class: string | null
          student_id: string | null
          student_name: string
          transaction_date: string
          transaction_type: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          amount: number
          balance_after?: number | null
          created_at?: string | null
          id?: string
          notes?: string | null
          recorded_by?: string | null
          recorded_by_administrator_id?: string | null
          recorded_by_staff_id?: string | null
          semester?: string | null
          student_class?: string | null
          student_id?: string | null
          student_name: string
          transaction_date?: string
          transaction_type: string
        }
        Update: {
          academic_year?: string | null
          amount?: number
          balance_after?: number | null
          created_at?: string | null
          id?: string
          notes?: string | null
          recorded_by?: string | null
          recorded_by_administrator_id?: string | null
          recorded_by_staff_id?: string | null
          semester?: string | null
          student_class?: string | null
          student_id?: string | null
          student_name?: string
          transaction_date?: string
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_transactions_recorded_by_administrator_id_fkey"
            columns: ["recorded_by_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "savings_transactions_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "savings_transactions_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "savings_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "savings_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "savings_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "savings_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      school_dashboard_entries: {
        Row: {
          category: string
          created_at: string
          description: string | null
          extra_fields: NonNullable<Json>
          id: string
          is_sensitive: boolean
          order_position: number
          password: string | null
          table_data: Json | null
          tags: string[]
          title: string
          updated_at: string
          url: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          extra_fields?: NonNullable<Json>
          id?: string
          is_sensitive?: boolean
          order_position?: number
          password?: string | null
          table_data?: Json | null
          tags?: string[]
          title: string
          updated_at?: string
          url?: string | null
          username?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          extra_fields?: NonNullable<Json>
          id?: string
          is_sensitive?: boolean
          order_position?: number
          password?: string | null
          table_data?: Json | null
          tags?: string[]
          title?: string
          updated_at?: string
          url?: string | null
          username?: string | null
        }
        Relationships: []
      }
      school_settings: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      score_records: {
        Row: {
          academic_year: string
          created_at: string | null
          id: string
          max_score: number
          notes: string | null
          recorded_by: string | null
          score: number
          score_type: string
          semester: string
          student_id: string
          subject: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          created_at?: string | null
          id?: string
          max_score?: number
          notes?: string | null
          recorded_by?: string | null
          score?: number
          score_type?: string
          semester?: string
          student_id: string
          subject: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: string
          created_at?: string | null
          id?: string
          max_score?: number
          notes?: string | null
          recorded_by?: string | null
          score?: number
          score_type?: string
          semester?: string
          student_id?: string
          subject?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "score_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "score_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "score_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      shared_quick_menu: {
        Row: {
          id: number
          known_catalog_ids: string[]
          menu_item_ids: string[]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          known_catalog_ids?: string[]
          menu_item_ids?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          known_catalog_ids?: string[]
          menu_item_ids?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      signatures: {
        Row: {
          entity_id: string
          entity_type: string
          id: string
          role: string
          signature_url: string
          signed_at: string | null
          signer_name: string
          signer_position: string | null
          signer_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          entity_id: string
          entity_type: string
          id?: string
          role?: string
          signature_url: string
          signed_at?: string | null
          signer_name: string
          signer_position?: string | null
          signer_user_id?: string | null
        }
        Update: {
          entity_id?: string
          entity_type?: string
          id?: string
          role?: string
          signature_url?: string
          signed_at?: string | null
          signer_name?: string
          signer_position?: string | null
          signer_user_id?: string | null
        }
        Relationships: []
      }
      staff: {
        Row: {
          academic_rank: string | null
          created_at: string | null
          degree: string | null
          department: string | null
          education: string | null
          email: string | null
          experience: string | null
          extra_info: Json | null
          id: string
          major: string | null
          name: string
          order_position: number | null
          phone: string | null
          photo_url: string | null
          position: string
          staff_type: string
          subject: string | null
          updated_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          academic_rank?: string | null
          created_at?: string | null
          degree?: string | null
          department?: string | null
          education?: string | null
          email?: string | null
          experience?: string | null
          extra_info?: Json | null
          id?: string
          major?: string | null
          name: string
          order_position?: number | null
          phone?: string | null
          photo_url?: string | null
          position: string
          staff_type?: string
          subject?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          academic_rank?: string | null
          created_at?: string | null
          degree?: string | null
          department?: string | null
          education?: string | null
          email?: string | null
          experience?: string | null
          extra_info?: Json | null
          id?: string
          major?: string | null
          name?: string
          order_position?: number | null
          phone?: string | null
          photo_url?: string | null
          position?: string
          staff_type?: string
          subject?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      student_achievements: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          order_position: number | null
          title: string
          year: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          order_position?: number | null
          title: string
          year?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          order_position?: number | null
          title?: string
          year?: string | null
        }
        Relationships: []
      }
      student_activities: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          members: number | null
          name: string
          order_position: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          members?: number | null
          name: string
          order_position?: number | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          members?: number | null
          name?: string
          order_position?: number | null
        }
        Relationships: []
      }
      student_council: {
        Row: {
          class: string | null
          created_at: string | null
          id: string
          image_url: string | null
          initial: string | null
          is_active: boolean | null
          name: string
          order_position: number | null
          position: string
        }
        ComputedFields: never
        Insert: {
          class?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          initial?: string | null
          is_active?: boolean | null
          name: string
          order_position?: number | null
          position: string
        }
        Update: {
          class?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          initial?: string | null
          is_active?: boolean | null
          name?: string
          order_position?: number | null
          position?: string
        }
        Relationships: []
      }
      student_documents: {
        Row: {
          category_key: string
          created_at: string | null
          doc_date: string
          file_url: string | null
          id: string
          notes: string | null
          recorded_by: string | null
          student_id: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          category_key: string
          created_at?: string | null
          doc_date?: string
          file_url?: string | null
          id?: string
          notes?: string | null
          recorded_by?: string | null
          student_id: string
          title?: string | null
        }
        Update: {
          category_key?: string
          created_at?: string | null
          doc_date?: string
          file_url?: string | null
          id?: string
          notes?: string | null
          recorded_by?: string | null
          student_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_growth_measurements: {
        Row: {
          bmi: number | null
          created_at: string
          height_cm: number | null
          id: string
          measured_at: string
          notes: string | null
          recorded_by: string | null
          student_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          bmi?: never
          created_at?: string
          height_cm?: number | null
          id?: string
          measured_at: string
          notes?: string | null
          recorded_by?: string | null
          student_id: string
          weight_kg?: number | null
        }
        Update: {
          bmi?: never
          created_at?: string
          height_cm?: number | null
          id?: string
          measured_at?: string
          notes?: string | null
          recorded_by?: string | null
          student_id?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "student_growth_measurements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_growth_measurements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_growth_measurements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_growth_measurements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_health_records: {
        Row: {
          allergies: string[] | null
          blood_type: string | null
          chronic_conditions: string[] | null
          dental_status: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relation: string | null
          medications: string | null
          notes: string | null
          student_id: string
          updated_at: string
          updated_by: string | null
          vision_left: string | null
          vision_right: string | null
        }
        ComputedFields: never
        Insert: {
          allergies?: string[] | null
          blood_type?: string | null
          chronic_conditions?: string[] | null
          dental_status?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          medications?: string | null
          notes?: string | null
          student_id: string
          updated_at?: string
          updated_by?: string | null
          vision_left?: string | null
          vision_right?: string | null
        }
        Update: {
          allergies?: string[] | null
          blood_type?: string | null
          chronic_conditions?: string[] | null
          dental_status?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          medications?: string | null
          notes?: string | null
          student_id?: string
          updated_at?: string
          updated_by?: string | null
          vision_left?: string | null
          vision_right?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_health_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_health_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_health_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_health_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_home_visits: {
        Row: {
          created_at: string | null
          findings: string | null
          id: string
          photo_urls: string[] | null
          student_id: string
          visit_date: string
          visitors: string[] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          findings?: string | null
          id?: string
          photo_urls?: string[] | null
          student_id: string
          visit_date?: string
          visitors?: string[] | null
        }
        Update: {
          created_at?: string | null
          findings?: string | null
          id?: string
          photo_urls?: string[] | null
          student_id?: string
          visit_date?: string
          visitors?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "student_home_visits_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_home_visits_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_home_visits_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_home_visits_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_indicator_assessments: {
        Row: {
          academic_year: string
          assessed_by: string | null
          created_at: string
          id: string
          indicator_id: string
          level: number | null
          note: string | null
          semester: string | null
          source: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          assessed_by?: string | null
          created_at?: string
          id?: string
          indicator_id: string
          level?: number | null
          note?: string | null
          semester?: string | null
          source?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          assessed_by?: string | null
          created_at?: string
          id?: string
          indicator_id?: string
          level?: number | null
          note?: string | null
          semester?: string | null
          source?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_indicator_assessments_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "curriculum_indicators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_indicator_assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_indicator_assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_indicator_assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_indicator_assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_indicator_events: {
        Row: {
          created_at: string
          event_date: string
          game_slug: string | null
          id: string
          indicator_id: string
          passed: boolean
          score: number | null
          session_id: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_date?: string
          game_slug?: string | null
          id?: string
          indicator_id: string
          passed?: boolean
          score?: number | null
          session_id?: string | null
          student_id: string
        }
        Update: {
          created_at?: string
          event_date?: string
          game_slug?: string | null
          id?: string
          indicator_id?: string
          passed?: boolean
          score?: number | null
          session_id?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_indicator_events_indicator_id_fkey"
            columns: ["indicator_id"]
            isOneToOne: false
            referencedRelation: "curriculum_indicators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_indicator_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "game_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_indicator_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_indicator_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_indicator_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_indicator_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_individual_tasks: {
        Row: {
          category: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          missed_count: number
          notes: string | null
          status: string
          student_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          missed_count?: number
          notes?: string | null
          status?: string
          student_id: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          missed_count?: number
          notes?: string | null
          status?: string
          student_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_individual_tasks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_individual_tasks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_individual_tasks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_individual_tasks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_meal_budget: {
        Row: {
          academic_year: number
          id: string
          meal_subsidy: number | null
          milk_subsidy: number | null
          notes: string | null
          period: string
          recorded_at: string | null
          recorded_by: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year: number
          id?: string
          meal_subsidy?: number | null
          milk_subsidy?: number | null
          notes?: string | null
          period: string
          recorded_at?: string | null
          recorded_by?: string | null
          student_id: string
        }
        Update: {
          academic_year?: number
          id?: string
          meal_subsidy?: number | null
          milk_subsidy?: number | null
          notes?: string | null
          period?: string
          recorded_at?: string | null
          recorded_by?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_meal_budget_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_meal_budget_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_meal_budget_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_meal_budget_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_obec_evaluations: {
        Row: {
          academic_year: string
          category_key: string
          created_at: string | null
          evaluated_by: string | null
          evaluation_type: string
          id: string
          item_key: string | null
          notes: string | null
          score: number | null
          semester: string
          status: string | null
          student_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          category_key: string
          created_at?: string | null
          evaluated_by?: string | null
          evaluation_type: string
          id?: string
          item_key?: string | null
          notes?: string | null
          score?: number | null
          semester?: string
          status?: string | null
          student_id: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: string
          category_key?: string
          created_at?: string | null
          evaluated_by?: string | null
          evaluation_type?: string
          id?: string
          item_key?: string | null
          notes?: string | null
          score?: number | null
          semester?: string
          status?: string | null
          student_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_obec_evaluations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_obec_evaluations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_obec_evaluations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_obec_evaluations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_pet_wallets: {
        Row: {
          balance: number
          created_at: string
          lifetime_earned: number
          lifetime_spent: number
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          lifetime_earned?: number
          lifetime_spent?: number
          student_id: string
          updated_at?: string
        }
        Update: {
          balance?: number
          created_at?: string
          lifetime_earned?: number
          lifetime_spent?: number
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_pet_wallets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_pet_wallets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_pet_wallets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_pet_wallets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_pets: {
        Row: {
          acquired_at: string
          bond_xp: number
          id: string
          is_equipped: boolean
          nickname: string | null
          pet_id: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          bond_xp?: number
          id?: string
          is_equipped?: boolean
          nickname?: string | null
          pet_id: string
          student_id: string
          updated_at?: string
        }
        Update: {
          acquired_at?: string
          bond_xp?: number
          id?: string
          is_equipped?: boolean
          nickname?: string | null
          pet_id?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_pets_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pet_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_pets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_pets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_pets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_pets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_sdq_responses: {
        Row: {
          academic_year: number
          assessed_at: string | null
          assessor_name: string | null
          id: string
          interpretation: string | null
          scores: NonNullable<Json>
          student_id: string
          total_score: number | null
        }
        ComputedFields: never
        Insert: {
          academic_year: number
          assessed_at?: string | null
          assessor_name?: string | null
          id?: string
          interpretation?: string | null
          scores?: NonNullable<Json>
          student_id: string
          total_score?: number | null
        }
        Update: {
          academic_year?: number
          assessed_at?: string | null
          assessor_name?: string | null
          id?: string
          interpretation?: string | null
          scores?: NonNullable<Json>
          student_id?: string
          total_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "student_sdq_responses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_sdq_responses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_sdq_responses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_sdq_responses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_special_needs: {
        Row: {
          created_at: string | null
          description: string | null
          end_date: string | null
          id: string
          need_type: string
          notes: string | null
          start_date: string | null
          status: string | null
          student_id: string
          support_by: string | null
          support_plan: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          need_type: string
          notes?: string | null
          start_date?: string | null
          status?: string | null
          student_id: string
          support_by?: string | null
          support_plan?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          need_type?: string
          notes?: string | null
          start_date?: string | null
          status?: string | null
          student_id?: string
          support_by?: string | null
          support_plan?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_special_needs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_special_needs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_special_needs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_special_needs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_stats: {
        Row: {
          color: string | null
          created_at: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          label: string
          order_position: number | null
          value: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          label: string
          order_position?: number | null
          value: string
        }
        Update: {
          color?: string | null
          created_at?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          label?: string
          order_position?: number | null
          value?: string
        }
        Relationships: []
      }
      student_term_promotion_records: {
        Row: {
          academic_pass: boolean | null
          academic_year: string
          activities_status: boolean | null
          approved_at: string | null
          approved_by: string | null
          attendance_percent: number | null
          attendance_status: boolean | null
          character_grade: string | null
          competency_grade: string | null
          created_at: string | null
          gpa: number | null
          id: string
          indicator_status: boolean | null
          parent_comment: string | null
          promoted_to_level: string | null
          promotion_decision: string | null
          reading_grade: string | null
          retained_reason: string | null
          student_id: string
          teacher_comment_term1: string | null
          teacher_comment_term2: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          academic_pass?: boolean | null
          academic_year: string
          activities_status?: boolean | null
          approved_at?: string | null
          approved_by?: string | null
          attendance_percent?: number | null
          attendance_status?: boolean | null
          character_grade?: string | null
          competency_grade?: string | null
          created_at?: string | null
          gpa?: number | null
          id?: string
          indicator_status?: boolean | null
          parent_comment?: string | null
          promoted_to_level?: string | null
          promotion_decision?: string | null
          reading_grade?: string | null
          retained_reason?: string | null
          student_id: string
          teacher_comment_term1?: string | null
          teacher_comment_term2?: string | null
          updated_at?: string | null
        }
        Update: {
          academic_pass?: boolean | null
          academic_year?: string
          activities_status?: boolean | null
          approved_at?: string | null
          approved_by?: string | null
          attendance_percent?: number | null
          attendance_status?: boolean | null
          character_grade?: string | null
          competency_grade?: string | null
          created_at?: string | null
          gpa?: number | null
          id?: string
          indicator_status?: boolean | null
          parent_comment?: string | null
          promoted_to_level?: string | null
          promotion_decision?: string | null
          reading_grade?: string | null
          retained_reason?: string | null
          student_id?: string
          teacher_comment_term1?: string | null
          teacher_comment_term2?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_term_promotion_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_term_promotion_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_term_promotion_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_term_promotion_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_vaccinations: {
        Row: {
          created_at: string
          dose_number: number | null
          given_by: string | null
          given_date: string
          id: string
          next_dose_date: string | null
          notes: string | null
          student_id: string
          vaccine_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dose_number?: number | null
          given_by?: string | null
          given_date: string
          id?: string
          next_dose_date?: string | null
          notes?: string | null
          student_id: string
          vaccine_name: string
        }
        Update: {
          created_at?: string
          dose_number?: number | null
          given_by?: string | null
          given_date?: string
          id?: string
          next_dose_date?: string | null
          notes?: string | null
          student_id?: string
          vaccine_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_vaccinations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_vaccinations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_vaccinations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_vaccinations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      students: {
        Row: {
          birth_date: string | null
          blood_type: string | null
          class: string
          class_number: number | null
          created_at: string | null
          current_amphoe: string | null
          current_house_no: string | null
          current_moo: string | null
          current_phone: string | null
          current_postal_code: string | null
          current_province: string | null
          current_road: string | null
          current_tambon: string | null
          father_name: string | null
          first_name: string | null
          gender: string | null
          guardian_name: string | null
          guardian_relation: string | null
          id: string
          is_active: boolean | null
          last_name: string | null
          mother_name: string | null
          name: string
          national_id: string | null
          nationality: string | null
          nickname: string | null
          parent_name: string | null
          parent_phone: string | null
          photo_url: string | null
          registered_amphoe: string | null
          registered_house_no: string | null
          registered_moo: string | null
          registered_phone: string | null
          registered_postal_code: string | null
          registered_province: string | null
          registered_road: string | null
          registered_tambon: string | null
          religion: string | null
          room: string | null
          student_code: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          blood_type?: string | null
          class: string
          class_number?: number | null
          created_at?: string | null
          current_amphoe?: string | null
          current_house_no?: string | null
          current_moo?: string | null
          current_phone?: string | null
          current_postal_code?: string | null
          current_province?: string | null
          current_road?: string | null
          current_tambon?: string | null
          father_name?: string | null
          first_name?: string | null
          gender?: string | null
          guardian_name?: string | null
          guardian_relation?: string | null
          id?: string
          is_active?: boolean | null
          last_name?: string | null
          mother_name?: string | null
          name: string
          national_id?: string | null
          nationality?: string | null
          nickname?: string | null
          parent_name?: string | null
          parent_phone?: string | null
          photo_url?: string | null
          registered_amphoe?: string | null
          registered_house_no?: string | null
          registered_moo?: string | null
          registered_phone?: string | null
          registered_postal_code?: string | null
          registered_province?: string | null
          registered_road?: string | null
          registered_tambon?: string | null
          religion?: string | null
          room?: string | null
          student_code?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          birth_date?: string | null
          blood_type?: string | null
          class?: string
          class_number?: number | null
          created_at?: string | null
          current_amphoe?: string | null
          current_house_no?: string | null
          current_moo?: string | null
          current_phone?: string | null
          current_postal_code?: string | null
          current_province?: string | null
          current_road?: string | null
          current_tambon?: string | null
          father_name?: string | null
          first_name?: string | null
          gender?: string | null
          guardian_name?: string | null
          guardian_relation?: string | null
          id?: string
          is_active?: boolean | null
          last_name?: string | null
          mother_name?: string | null
          name?: string
          national_id?: string | null
          nationality?: string | null
          nickname?: string | null
          parent_name?: string | null
          parent_phone?: string | null
          photo_url?: string | null
          registered_amphoe?: string | null
          registered_house_no?: string | null
          registered_moo?: string | null
          registered_phone?: string | null
          registered_postal_code?: string | null
          registered_province?: string | null
          registered_road?: string | null
          registered_tambon?: string | null
          religion?: string | null
          room?: string | null
          student_code?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      supervision_records: {
        Row: {
          created_at: string | null
          followup_date: string | null
          grade_observed: string | null
          id: string
          improvements: string | null
          recommendations: string | null
          staff_id: string
          status: string | null
          strengths: string | null
          subject_observed: string | null
          supervisor: string
          visit_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          followup_date?: string | null
          grade_observed?: string | null
          id?: string
          improvements?: string | null
          recommendations?: string | null
          staff_id: string
          status?: string | null
          strengths?: string | null
          subject_observed?: string | null
          supervisor: string
          visit_date?: string
        }
        Update: {
          created_at?: string | null
          followup_date?: string | null
          grade_observed?: string | null
          id?: string
          improvements?: string | null
          recommendations?: string | null
          staff_id?: string
          status?: string | null
          strengths?: string | null
          subject_observed?: string | null
          supervisor?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "supervision_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supervision_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      supply_items: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          location: string | null
          min_stock: number
          name: string
          note: string | null
          stock: number
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          location?: string | null
          min_stock?: number
          name: string
          note?: string | null
          stock?: number
          unit?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          location?: string | null
          min_stock?: number
          name?: string
          note?: string | null
          stock?: number
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      supply_requests: {
        Row: {
          created_at: string
          id: string
          item_id: string
          purpose: string | null
          quantity: number
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          staff_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          purpose?: string | null
          quantity: number
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          staff_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          purpose?: string | null
          quantity?: number
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          staff_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "supply_requests_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "supply_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "supply_requests_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      survey_questions: {
        Row: {
          id: string
          is_required: boolean
          options: Json | null
          order_index: number
          question_text: string
          survey_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_required?: boolean
          options?: Json | null
          order_index: number
          question_text: string
          survey_id: string
          type: string
        }
        Update: {
          id?: string
          is_required?: boolean
          options?: Json | null
          order_index?: number
          question_text?: string
          survey_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_questions_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          answers: NonNullable<Json>
          id: string
          respondent_user_id: string | null
          submitted_at: string
          survey_id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          id?: string
          respondent_user_id?: string | null
          submitted_at?: string
          survey_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          id?: string
          respondent_user_id?: string | null
          submitted_at?: string
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          audience: string
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string | null
          id: string
          is_anonymous: boolean
          is_published: boolean
          response_count: number
          starts_at: string | null
          target_class: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          is_anonymous?: boolean
          is_published?: boolean
          response_count?: number
          starts_at?: string | null
          target_class?: string | null
          title: string
        }
        Update: {
          audience?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          is_anonymous?: boolean
          is_published?: boolean
          response_count?: number
          starts_at?: string | null
          target_class?: string | null
          title?: string
        }
        Relationships: []
      }
      teacher_class_assignments: {
        Row: {
          academic_year: string
          class_name: string
          created_at: string
          id: string
          is_multi_grade: boolean
          is_primary_homeroom: boolean
          notes: string | null
          teacher_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          class_name: string
          created_at?: string
          id?: string
          is_multi_grade?: boolean
          is_primary_homeroom?: boolean
          notes?: string | null
          teacher_id: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          class_name?: string
          created_at?: string
          id?: string
          is_multi_grade?: boolean
          is_primary_homeroom?: boolean
          notes?: string | null
          teacher_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_class_assignments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_class_assignments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      teaching_materials: {
        Row: {
          condition: string | null
          created_at: string | null
          id: string
          material_type: string | null
          notes: string | null
          quantity: number | null
          storage_location: string | null
          subject: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          condition?: string | null
          created_at?: string | null
          id?: string
          material_type?: string | null
          notes?: string | null
          quantity?: number | null
          storage_location?: string | null
          subject?: string | null
          title: string
        }
        Update: {
          condition?: string | null
          created_at?: string | null
          id?: string
          material_type?: string | null
          notes?: string | null
          quantity?: number | null
          storage_location?: string | null
          subject?: string | null
          title?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          order_position: number | null
          quote: string
          rating: number | null
          role: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          order_position?: number | null
          quote: string
          rating?: number | null
          role?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          order_position?: number | null
          quote?: string
          rating?: number | null
          role?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      thai_vocab_categories: {
        Row: {
          description: string | null
          icon: string | null
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          icon?: string | null
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          description?: string | null
          icon?: string | null
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      thai_vocab_items: {
        Row: {
          category_slug: string
          classifier_for: string | null
          created_at: string
          difficulty: number | null
          emoji: string | null
          grade: string | null
          id: string
          indicator_code: string | null
          meaning: string
          note: string | null
          origin_lang: string | null
          pair_id: string | null
          reading: string
          sort_order: number
          synonym_group: string | null
          tags: string[]
          updated_at: string
          word: string
        }
        ComputedFields: never
        Insert: {
          category_slug: string
          classifier_for?: string | null
          created_at?: string
          difficulty?: number | null
          emoji?: string | null
          grade?: string | null
          id?: string
          indicator_code?: string | null
          meaning: string
          note?: string | null
          origin_lang?: string | null
          pair_id?: string | null
          reading: string
          sort_order?: number
          synonym_group?: string | null
          tags?: string[]
          updated_at?: string
          word: string
        }
        Update: {
          category_slug?: string
          classifier_for?: string | null
          created_at?: string
          difficulty?: number | null
          emoji?: string | null
          grade?: string | null
          id?: string
          indicator_code?: string | null
          meaning?: string
          note?: string | null
          origin_lang?: string | null
          pair_id?: string | null
          reading?: string
          sort_order?: number
          synonym_group?: string | null
          tags?: string[]
          updated_at?: string
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "thai_vocab_items_category_slug_fkey"
            columns: ["category_slug"]
            isOneToOne: false
            referencedRelation: "thai_vocab_categories"
            referencedColumns: ["slug"]
          },
        ]
      }
      thai_vocab_missed: {
        Row: {
          category_slug: string
          created_at: string
          id: string
          last_missed_at: string
          meaning: string | null
          miss_count: number
          reading: string | null
          student_id: string
          word: string
        }
        ComputedFields: never
        Insert: {
          category_slug: string
          created_at?: string
          id?: string
          last_missed_at?: string
          meaning?: string | null
          miss_count?: number
          reading?: string | null
          student_id: string
          word: string
        }
        Update: {
          category_slug?: string
          created_at?: string
          id?: string
          last_missed_at?: string
          meaning?: string | null
          miss_count?: number
          reading?: string | null
          student_id?: string
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "thai_vocab_missed_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "thai_vocab_missed_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "thai_vocab_missed_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thai_vocab_missed_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      ticker_items: {
        Row: {
          created_at: string
          end_at: string | null
          id: string
          is_active: boolean
          link: string | null
          sort_order: number
          start_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_at?: string | null
          id?: string
          is_active?: boolean
          link?: string | null
          sort_order?: number
          start_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_at?: string | null
          id?: string
          is_active?: boolean
          link?: string | null
          sort_order?: number
          start_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      training_records: {
        Row: {
          budget: number | null
          certificate_url: string | null
          course_name: string
          created_at: string | null
          end_date: string | null
          hours: number | null
          id: string
          location: string | null
          notes: string | null
          provider: string | null
          staff_id: string | null
          start_date: string
          status: string | null
          training_type: string | null
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          certificate_url?: string | null
          course_name: string
          created_at?: string | null
          end_date?: string | null
          hours?: number | null
          id?: string
          location?: string | null
          notes?: string | null
          provider?: string | null
          staff_id?: string | null
          start_date: string
          status?: string | null
          training_type?: string | null
        }
        Update: {
          budget?: number | null
          certificate_url?: string | null
          course_name?: string
          created_at?: string | null
          end_date?: string | null
          hours?: number | null
          id?: string
          location?: string | null
          notes?: string | null
          provider?: string | null
          staff_id?: string | null
          start_date?: string
          status?: string | null
          training_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      user_dashboard_layout: {
        Row: {
          updated_at: string
          user_id: string
          widgets: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          updated_at?: string
          user_id: string
          widgets?: NonNullable<Json>
        }
        Update: {
          updated_at?: string
          user_id?: string
          widgets?: NonNullable<Json>
        }
        Relationships: []
      }
      user_menu_permissions: {
        Row: {
          created_at: string
          menu_ids: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          menu_ids?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          menu_ids?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_quick_menu_preferences: {
        Row: {
          context: string
          menu_item_ids: string[]
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          context: string
          menu_item_ids?: string[]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          context?: string
          menu_item_ids?: string[]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          administrator_id: string | null
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"] | null
          staff_id: string | null
          student_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          administrator_id?: string | null
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"] | null
          staff_id?: string | null
          student_id?: string | null
          user_id?: string | null
        }
        Update: {
          administrator_id?: string | null
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"] | null
          staff_id?: string | null
          student_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_administrator_id_fkey"
            columns: ["administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "user_roles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "user_roles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "user_roles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      waste_bank_showcase_photos: {
        Row: {
          activity_date: string | null
          caption: string
          category: string
          created_at: string
          created_by: string | null
          id: string
          is_published: boolean
          report_id: string
          sort_order: number
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activity_date?: string | null
          caption?: string
          category: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_published?: boolean
          report_id: string
          sort_order?: number
          storage_path: string
          updated_at?: string
        }
        Update: {
          activity_date?: string | null
          caption?: string
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_published?: boolean
          report_id?: string
          sort_order?: number
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "waste_bank_showcase_photos_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "waste_bank_showcase_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      waste_bank_showcase_reports: {
        Row: {
          academic_year: string
          created_at: string
          goal_text: string
          highlight_text: string
          id: string
          introduction: string
          semester: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year: string
          created_at?: string
          goal_text?: string
          highlight_text?: string
          id?: string
          introduction?: string
          semester: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          academic_year?: string
          created_at?: string
          goal_text?: string
          highlight_text?: string
          id?: string
          introduction?: string
          semester?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      waste_categories: {
        Row: {
          color: string | null
          created_at: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          order_position: number | null
          points_per_item: number
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          order_position?: number | null
          points_per_item: number
        }
        Update: {
          color?: string | null
          created_at?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          order_position?: number | null
          points_per_item?: number
        }
        Relationships: []
      }
      waste_lucky_spins: {
        Row: {
          bonus_points_awarded: number
          id: string
          recorded_by: string | null
          spin_result: string
          spun_at: string
          student_class: string | null
          student_id: string
          student_name: string
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          bonus_points_awarded?: number
          id?: string
          recorded_by?: string | null
          spin_result: string
          spun_at?: string
          student_class?: string | null
          student_id: string
          student_name: string
          transaction_id?: string | null
        }
        Update: {
          bonus_points_awarded?: number
          id?: string
          recorded_by?: string | null
          spin_result?: string
          spun_at?: string
          student_class?: string | null
          student_id?: string
          student_name?: string
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "waste_lucky_spins_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "waste_lucky_spins_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "waste_lucky_spins_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waste_lucky_spins_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "waste_lucky_spins_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "waste_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      waste_promotions: {
        Row: {
          badge_text: string | null
          banner_type: string
          bonus_points: number
          category_ids: string[] | null
          created_at: string
          days_of_week: number[] | null
          description: string | null
          end_date: string | null
          end_time: string | null
          id: string
          is_active: boolean
          multiplier: number
          order_position: number
          start_date: string | null
          start_time: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_text?: string | null
          banner_type?: string
          bonus_points?: number
          category_ids?: string[] | null
          created_at?: string
          days_of_week?: number[] | null
          description?: string | null
          end_date?: string | null
          end_time?: string | null
          id?: string
          is_active?: boolean
          multiplier?: number
          order_position?: number
          start_date?: string | null
          start_time?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          badge_text?: string | null
          banner_type?: string
          bonus_points?: number
          category_ids?: string[] | null
          created_at?: string
          days_of_week?: number[] | null
          description?: string | null
          end_date?: string | null
          end_time?: string | null
          id?: string
          is_active?: boolean
          multiplier?: number
          order_position?: number
          start_date?: string | null
          start_time?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      waste_transactions: {
        Row: {
          academic_year: string | null
          category_id: string
          created_at: string | null
          id: string
          notes: string | null
          points_earned: number
          quantity: number
          recorded_by: string | null
          recorded_by_administrator_id: string | null
          recorded_by_staff_id: string | null
          semester: string | null
          student_class: string | null
          student_id: string | null
          student_name: string
          transaction_date: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          category_id: string
          created_at?: string | null
          id?: string
          notes?: string | null
          points_earned: number
          quantity: number
          recorded_by?: string | null
          recorded_by_administrator_id?: string | null
          recorded_by_staff_id?: string | null
          semester?: string | null
          student_class?: string | null
          student_id?: string | null
          student_name: string
          transaction_date?: string | null
        }
        Update: {
          academic_year?: string | null
          category_id?: string
          created_at?: string | null
          id?: string
          notes?: string | null
          points_earned?: number
          quantity?: number
          recorded_by?: string | null
          recorded_by_administrator_id?: string | null
          recorded_by_staff_id?: string | null
          semester?: string | null
          student_class?: string | null
          student_id?: string | null
          student_name?: string
          transaction_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "waste_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "waste_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waste_transactions_recorded_by_administrator_id_fkey"
            columns: ["recorded_by_administrator_id"]
            isOneToOne: false
            referencedRelation: "administrators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waste_transactions_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waste_transactions_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "waste_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "waste_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "waste_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waste_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      worksheet_sets: {
        Row: {
          access: string
          config: NonNullable<Json>
          created_at: string
          id: string
          owner_staff_id: string
          seed: number
          title: string
          updated_at: string
          worksheet_key: string
        }
        ComputedFields: never
        Insert: {
          access?: string
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          owner_staff_id: string
          seed: number
          title: string
          updated_at?: string
          worksheet_key: string
        }
        Update: {
          access?: string
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          owner_staff_id?: string
          seed?: number
          title?: string
          updated_at?: string
          worksheet_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "worksheet_sets_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "worksheet_sets_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
    }
    Views: {
      game_student_stats: {
        Row: {
          first_5_avg: number | null
          first_played_at: string | null
          game_slug: string | null
          last_5_avg: number | null
          last_played_at: string | null
          personal_best: number | null
          plays_count: number | null
          student_id: string | null
          total_xp: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      pixel_forest_balance_summary: {
        Row: {
          average_value: number | null
          chapter: number | null
          event_count: number | null
          event_type: string | null
          hero_class: string | null
          play_day: string | null
          player_count: number | null
          zone: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      reading_student_summary: {
        Row: {
          class_name: string | null
          full_name: string | null
          photo_url: string | null
          reading_tier: string | null
          student_code: string | null
          student_id: string | null
          total_books: number | null
          total_pages: number | null
          total_points: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      savings_student_summary: {
        Row: {
          class_name: string | null
          current_balance: number | null
          deposit_count: number | null
          full_name: string | null
          photo_url: string | null
          student_code: string | null
          student_id: string | null
          total_deposits: number | null
          total_transactions: number | null
          total_withdrawals: number | null
          withdraw_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      student_global_profile: {
        Row: {
          active_days: number | null
          games_played: number | null
          last_played_at: string | null
          plays_count: number | null
          student_id: string | null
          total_xp: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_latest_growth: {
        Row: {
          bmi: number | null
          height_cm: number | null
          measured_at: string | null
          student_id: string | null
          weight_kg: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "student_growth_measurements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_growth_measurements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "student_growth_measurements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_growth_measurements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      student_subject_xp: {
        Row: {
          student_id: string | null
          subject_key: string | null
          xp: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "reading_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "savings_student_summary"
            referencedColumns: ["student_id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "waste_student_summary"
            referencedColumns: ["student_id"]
          },
        ]
      }
      training_per_staff_view: {
        Row: {
          academic_year_be: number | null
          certificate_url: string | null
          course_name: string | null
          created_at: string | null
          end_date: string | null
          hours: number | null
          id: string | null
          provider: string | null
          staff_id: string | null
          start_date: string | null
          training_type: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year_be?: never
          certificate_url?: string | null
          course_name?: string | null
          created_at?: string | null
          end_date?: string | null
          hours?: number | null
          id?: string | null
          provider?: string | null
          staff_id?: string | null
          start_date?: string | null
          training_type?: string | null
        }
        Update: {
          academic_year_be?: never
          certificate_url?: string | null
          course_name?: string | null
          created_at?: string | null
          end_date?: string | null
          hours?: number | null
          id?: string | null
          provider?: string | null
          staff_id?: string | null
          start_date?: string | null
          training_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "v_educational_hub_teachers"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      training_public_view: {
        Row: {
          academic_year_be: number | null
          certificate_url: string | null
          course_name: string | null
          created_at: string | null
          end_date: string | null
          hours: number | null
          id: string | null
          provider: string | null
          start_date: string | null
          training_type: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year_be?: never
          certificate_url?: string | null
          course_name?: string | null
          created_at?: string | null
          end_date?: string | null
          hours?: number | null
          id?: string | null
          provider?: string | null
          start_date?: string | null
          training_type?: string | null
        }
        Update: {
          academic_year_be?: never
          certificate_url?: string | null
          course_name?: string | null
          created_at?: string | null
          end_date?: string | null
          hours?: number | null
          id?: string | null
          provider?: string | null
          start_date?: string | null
          training_type?: string | null
        }
        Relationships: []
      }
      v_aggregated_calendar: {
        Row: {
          end_date: string | null
          location: string | null
          source: string | null
          source_id: string | null
          start_date: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_budget_summary: {
        Row: {
          allocated: number | null
          category_id: string | null
          code: string | null
          committed: number | null
          fiscal_year: number | null
          name: string | null
          paid: number | null
          refunded: number | null
          remaining: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_docs_hub_kpi: {
        Row: {
          active_this_month: number | null
          outgoing_this_month: number | null
          pending_count: number | null
          training_this_month: number | null
          upcoming_meetings: number | null
          urgent_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_educational_hub_teachers: {
        Row: {
          accent_color: string | null
          banner_url: string | null
          counts_by_category: Json | null
          department: string | null
          external_url: string | null
          hub_bio: string | null
          is_hub_active: boolean | null
          last_item_at: string | null
          name: string | null
          order_position: number | null
          photo_url: string | null
          position: string | null
          staff_id: string | null
          subject: string | null
          total_items: number | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_recent_documents_unified: {
        Row: {
          entity_id: string | null
          entity_type: string | null
          event_at: string | null
          staff_id: string | null
          status: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_student_indicator_mastery: {
        Row: {
          any_passed: boolean | null
          assessed_level: number | null
          assessed_source: string | null
          attempts: number | null
          best_score: number | null
          indicator_id: string | null
          last_event: string | null
          status: string | null
          student_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_urgent_documents: {
        Row: {
          badge: string | null
          created_at: string | null
          doc_date: string | null
          due_date: string | null
          entity_id: string | null
          entity_type: string | null
          staff_id: string | null
          status: string | null
          subtitle: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      waste_student_summary: {
        Row: {
          available_points: number | null
          carried_over_points: number | null
          class_name: string | null
          current_term_points_earned: number | null
          current_term_points_spent: number | null
          full_name: string | null
          photo_url: string | null
          student_code: string | null
          student_id: string | null
          total_items: number | null
          total_points_earned: number | null
          total_points_spent: number | null
          total_transactions: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      active_term: {
        Args: Record<PropertyKey, never>
        Returns: {
          sem: string
          year: string
        }[]
      }
      add_tracking_note: {
        Args: { p_entity_id: string; p_entity_type: string; p_note: string }
        Returns: string
      }
      admin_claim_and_approve_reward: {
        Args: { p_code: string; p_quantity?: number; p_reward_id: string }
        Returns: string
      }
      admin_reset_game_sessions: {
        Args: { p_game_slug: string; p_student_id?: string }
        Returns: Json
      }
      admin_set_reward_stock: {
        Args: { p_new_stock: number; p_reward_id: string }
        Returns: number
      }
      approve_reward_claim: { Args: { p_claim_id: string }; Returns: undefined }
      approve_supply_request: {
        Args: { p_request_id: string; p_review_note?: string }
        Returns: {
          created_at: string
          id: string
          item_id: string
          purpose: string | null
          quantity: number
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          staff_id: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "supply_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auth_role: { Args: Record<PropertyKey, never>; Returns: string }
      batch_set_game_indicators: { Args: { p_mappings: Json }; Returns: Json }
      bkk_today: { Args: Record<PropertyKey, never>; Returns: string }
      buy_student_pet: {
        Args: { p_pet_code: string; p_student_code: string }
        Returns: Json
      }
      can_approve_reward: { Args: { p_reward_id: string }; Returns: boolean }
      cancel_classroom_privilege_redemption: {
        Args: { p_redemption_id: string }
        Returns: {
          redemption_id: string
          refunded_points: number
          status: string
          stock_restored: boolean
        }[]
      }
      child_mastery: { Args: { p_student_id: string }; Returns: Json }
      claim_reward: {
        Args: { p_code: string; p_quantity?: number; p_reward_id: string }
        Returns: string
      }
      class_indicator_heatmap: {
        Args: { p_class: string; p_grade: string; p_subject_key: string }
        Returns: Json
      }
      clean_duplicate_homeroom_assignments: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      count_research_rounds_today: {
        Args: { p_student_code: string; p_study_id: string }
        Returns: Json
      }
      create_savings_goal: {
        Args: {
          p_category?: string
          p_icon?: string
          p_student_code?: string
          p_student_id: string
          p_target_amount: number
          p_target_date?: string
          p_title: string
        }
        Returns: string
      }
      create_savings_goal_by_code: {
        Args: {
          p_category?: string
          p_code: string
          p_icon?: string
          p_target_amount: number
          p_target_date?: string
          p_title: string
        }
        Returns: string
      }
      delete_exam_set: { Args: { p_exam_set_id: string }; Returns: undefined }
      delete_savings_goal: { Args: { p_goal_id: string }; Returns: boolean }
      delete_savings_transaction: {
        Args: { p_transaction_id: string }
        Returns: {
          transaction_id: string
        }[]
      }
      english_quest_complete_lesson: {
        Args: {
          p_correct: number
          p_lesson_id: string
          p_student_code: string
          p_total: number
        }
        Returns: Json
      }
      english_quest_get_state: {
        Args: { p_student_code: string }
        Returns: Json
      }
      english_quest_set_mascot: {
        Args: { p_name: string; p_student_code: string }
        Returns: Json
      }
      enroll_class_students_to_gradebook: {
        Args: { p_academic_year: string; p_grade_level: string }
        Returns: Json
      }
      equip_student_pet: {
        Args: { p_pet_code: string; p_student_code: string }
        Returns: Json
      }
      finalize_classroom_competition: {
        Args: { p_competition_id: string; p_force?: boolean }
        Returns: Json
      }
      get_active_waste_promotions: {
        Args: Record<PropertyKey, never>
        Returns: {
          badge_text: string | null
          banner_type: string
          bonus_points: number
          category_ids: string[] | null
          created_at: string
          days_of_week: number[] | null
          description: string | null
          end_date: string | null
          end_time: string | null
          id: string
          is_active: boolean
          multiplier: number
          order_position: number
          start_date: string | null
          start_time: string | null
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "waste_promotions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_classroom_board_quiz_leaderboard: {
        Args: { p_class?: string; p_media_slug?: string }
        Returns: {
          accuracy_pct: number
          best_streak: number
          class_name: string
          class_number: number
          correct_count: number
          current_streak: number
          last_delta: number
          name: string
          photo_url: string
          questions_answered: number
          student_code: string
          student_id: string
          total_points: number
          updated_at: string
          wrong_count: number
        }[]
      }
      get_classroom_waste_rankings: {
        Args: {
          p_academic_year?: string
          p_month?: number
          p_semester?: string
          p_year?: number
        }
        Returns: {
          class_name: string
          items_per_student: number
          participating_students: number
          points_per_student: number
          rank: number
          student_count: number
          total_items: number
          total_points: number
        }[]
      }
      get_classroom_xp_sum: {
        Args: {
          class_name: string
          room_name?: string
          sem?: string
          year?: string
        }
        Returns: number
      }
      get_daily_challenge_leaderboard: {
        Args: { p_game_slug: string; p_limit?: number; p_student_code?: string }
        Returns: {
          class_label: string
          completed_at: string
          correct_count: number
          display_name: string
          duration_sec: number
          is_me: boolean
          photo_url: string
          rank: number
          score: number
          student_id: string
        }[]
      }
      get_daily_quest_overview: { Args: { p_date?: string }; Returns: Json }
      get_daily_quest_participation: {
        Args: { p_date?: string }
        Returns: {
          all_complete: boolean
          class: string
          completed_count: number
          name: string
          photo_url: string
          required_count: number
          student_id: string
          subjects_done: string[]
        }[]
      }
      get_daily_quest_status: {
        Args: { p_student_code: string }
        Returns: Json
      }
      get_daily_quest_streak_leaderboard: {
        Args: { p_limit?: number }
        Returns: {
          class: string
          current_streak: number
          name: string
          photo_url: string
          student_id: string
          total_points: number
        }[]
      }
      get_daily_quest_trend: {
        Args: { p_days?: number }
        Returns: {
          all_complete_count: number
          d: string
          participants: number
        }[]
      }
      get_db_size: { Args: Record<PropertyKey, never>; Returns: number }
      get_exam_indicator_coverage: {
        Args: { p_grade: string; p_subject: string }
        Returns: {
          indicator_code: string
          indicator_desc: string
          question_count: number
        }[]
      }
      get_exam_question_counts: {
        Args: { p_grade?: string }
        Returns: {
          count: number
          subject: string
        }[]
      }
      get_facebook_feed_meta: {
        Args: Record<PropertyKey, never>
        Returns: {
          enabled: boolean
          last_fetched_at: string
          last_status: string
          page_name: string
          page_url: string
          posts_count: number
          refresh_interval_hours: number
          sync_to_news: boolean
        }[]
      }
      get_game_leaderboard: {
        Args: { p_game_slug: string; p_limit?: number }
        Returns: {
          class_label: string
          display_name: string
          last_played_at: string
          personal_best: number
          photo_url: string
          plays_count: number
          student_id: string
          total_xp: number
        }[]
      }
      get_global_xp_leaderboard: {
        Args: { p_limit?: number; p_student_code?: string }
        Returns: {
          class_label: string
          display_name: string
          games_played: number
          is_me: boolean
          medals_count: number
          photo_url: string
          rank: number
          student_id: string
          total_xp: number
        }[]
      }
      get_multiply_race_class_overview: {
        Args: { p_class_filter?: string }
        Returns: {
          badge_bronze: number
          badge_gold: number
          badge_silver: number
          class_label: string
          daily_played_today: boolean
          daily_score_today: number
          display_name: string
          last_played_at: string
          photo_url: string
          student_code: string
          student_id: string
          total_correct: number
          total_wrong: number
          weakest_table: number
        }[]
      }
      get_multiply_race_mastery: {
        Args: { p_student_code: string }
        Returns: {
          badge_level: number
          correct_count: number
          fastest_avg_ms: number
          table_num: number
          weight: number
          wrong_count: number
        }[]
      }
      get_multiply_race_table_heatmap: {
        Args: { p_class_filter?: string }
        Returns: {
          table_num: number
          total_attempts: number
          total_correct: number
          total_wrong: number
          wrong_pct: number
        }[]
      }
      get_my_daily_status: {
        Args: { p_game_slug: string; p_student_code: string }
        Returns: {
          challenge_date: string
          correct_count: number
          played: boolean
          score: number
        }[]
      }
      get_online_game_stats: {
        Args: { p_days?: number }
        Returns: {
          avg_players: number
          avg_score_spread: number
          blowout_rate: number
          decisive_matches: number
          game_slug: string
          last_played_at: string
          matches: number
          repeat_rate: number
          solo_rate: number
          title: string
          total_participants: number
          unique_players: number
        }[]
      }
      get_online_head_to_head: {
        Args: { p_student_id: string }
        Returns: {
          class: string
          losses: number
          matches: number
          name: string
          opponent_id: string
          photo_url: string
          wins: number
        }[]
      }
      get_online_match_log: {
        Args: { p_game_slug?: string; p_limit?: number }
        Returns: {
          finished_at: string
          game_slug: string
          is_decisive: boolean
          is_tournament: boolean
          match_id: string
          player_count: number
          room_code: string
          standings: Json
          title: string
        }[]
      }
      get_online_overview: { Args: { p_days?: number }; Returns: Json }
      get_online_student_leaderboard: {
        Args: { p_days?: number; p_limit?: number }
        Returns: {
          class: string
          distinct_opponents: number
          last_played: string
          losses: number
          matches: number
          name: string
          photo_url: string
          student_id: string
          win_rate: number
          wins: number
        }[]
      }
      get_parent_savings_custody: {
        Args: { p_student_id: string }
        Returns: {
          available_to_withdraw: number
          custodian_administrator_id: string
          custodian_key: string
          custodian_name: string
          custodian_photo_url: string
          custodian_staff_id: string
          deposit_count: number
          net_balance: number
          total_deposits: number
          total_withdrawals: number
          withdraw_count: number
        }[]
      }
      get_parent_savings_history: {
        Args: { p_limit?: number; p_student_id: string }
        Returns: {
          academic_year: string
          amount: number
          balance_after: number
          created_at: string
          notes: string
          recorded_by: string
          recorded_by_photo_url: string
          semester: string
          transaction_date: string
          transaction_type: string
          txn_id: string
        }[]
      }
      get_parent_savings_summary: {
        Args: { p_student_id: string }
        Returns: {
          class_name: string | null
          current_balance: number | null
          deposit_count: number | null
          full_name: string | null
          photo_url: string | null
          student_code: string | null
          student_id: string | null
          total_deposits: number | null
          total_transactions: number | null
          total_withdrawals: number | null
          withdraw_count: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "savings_student_summary"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_math_survivors_profile: {
        Args: { p_student_code: string }
        Returns: Json
      }
      save_math_survivors_profile: {
        Args: {
          p_expected_version: number
          p_idempotency_key: string
          p_state: Json
          p_student_code: string
        }
        Returns: Json
      }
      get_pixel_forest_rpg_state: {
        Args: { p_student_code: string }
        Returns: Json
      }
      get_public_conduct_feed: {
        Args: {
          p_academic_year?: string
          p_limit?: number
          p_semester?: string
        }
        Returns: {
          academic_year: string
          category: string
          created_at: string
          id: string
          reason: string
          recorded_by: string
          score: number
          semester: string
          student_class: string
          student_id: string
          student_name: string
          student_photo_url: string
          type: string
        }[]
      }
      get_public_media_catalog: {
        Args: { p_subject?: string }
        Returns: {
          created_at: string
          description: string
          external_url: string
          grade_levels: string[]
          id: string
          sort_order: number
          subject: string
          thumbnail_url: string
          title: string
          view_count: number
        }[]
      }
      get_public_reading_leaderboard: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          class_name: string
          full_name: string
          photo_url: string
          reading_tier: string
          student_id: string
          total_books: number
          total_pages: number
          total_points: number
        }[]
      }
      get_public_savings_leaderboard: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          class_name: string
          deposit_count: number
          full_name: string
          photo_url: string
          student_id: string
          total_transactions: number
          withdraw_count: number
        }[]
      }
      get_public_savings_overview: {
        Args: { p_limit?: number }
        Returns: {
          photo_url: string
          student_class: string
          student_name: string
          transaction_date: string
          transaction_id: string
          transaction_type: string
        }[]
      }
      get_public_student_roster: {
        Args: { p_class?: string }
        Returns: {
          class: string
          class_number: number
          gender: string
          id: string
          is_active: boolean
          name: string
          photo_url: string
          room: string
          student_code: string
        }[]
      }
      get_research_study_public: { Args: { p_study_id: string }; Returns: Json }
      get_savings_custodian_reconciliation: {
        Args: { p_end?: string; p_start?: string }
        Returns: {
          custodian_administrator_id: string
          custodian_key: string
          custodian_name: string
          custodian_photo_url: string
          custodian_staff_id: string
          deposit_count: number
          net_custody_balance: number
          total_deposits: number
          total_withdrawals: number
          withdraw_count: number
        }[]
      }
      get_savings_deposit_count: {
        Args: { p_student_id: string }
        Returns: number
      }
      get_savings_history: {
        Args: { p_code: string; p_limit?: number }
        Returns: {
          academic_year: string
          amount: number
          balance_after: number
          created_at: string
          notes: string
          recorded_by: string
          recorded_by_photo_url: string
          semester: string
          transaction_date: string
          transaction_type: string
          txn_id: string
        }[]
      }
      get_school_savings_custody: {
        Args: Record<PropertyKey, never>
        Returns: {
          available_to_withdraw: number
          custodian_administrator_id: string
          custodian_key: string
          custodian_name: string
          custodian_photo_url: string
          custodian_staff_id: string
          deposit_count: number
          net_balance: number
          student_id: string
          total_deposits: number
          total_withdrawals: number
          withdraw_count: number
        }[]
      }
      get_storage_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          bucket_id: string
          file_count: number
          total_bytes: number
        }[]
      }
      get_student_companion: { Args: { p_identifier: string }; Returns: Json }
      get_student_history: {
        Args: { p_code: string; p_limit?: number }
        Returns: {
          academic_year: string
          balance_after: number
          claim_id: string
          claimed_at: string
          points_used: number
          quantity: number
          reward_image: string
          reward_name: string
          semester: string
          status: Database["public"]["Enums"]["reward_claim_status"]
          virtue_balance_after: number
          virtue_points_used: number
          waste_balance_after: number
          waste_points_used: number
        }[]
      }
      get_student_honor_profile: {
        Args: { p_student_code: string }
        Returns: Json
      }
      get_student_pet_state: { Args: { p_student_code: string }; Returns: Json }
      get_student_reading_history: {
        Args: { p_code: string; p_limit?: number }
        Returns: {
          book_author: string
          book_category: string
          book_title: string
          created_at: string
          id: string
          pages_read: number
          points_earned: number
          rating: number
          reading_date: string
          recorded_by: string
          status: string
          summary_notes: string
        }[]
      }
      get_student_savings_custody: {
        Args: { p_student_id: string }
        Returns: {
          available_to_withdraw: number
          custodian_administrator_id: string
          custodian_key: string
          custodian_name: string
          custodian_photo_url: string
          custodian_staff_id: string
          deposit_count: number
          net_balance: number
          total_deposits: number
          total_withdrawals: number
          withdraw_count: number
        }[]
      }
      get_student_savings_custody_by_code: {
        Args: { p_code: string }
        Returns: {
          available_to_withdraw: number
          custodian_administrator_id: string
          custodian_key: string
          custodian_name: string
          custodian_photo_url: string
          custodian_staff_id: string
          deposit_count: number
          net_balance: number
          total_deposits: number
          total_withdrawals: number
          withdraw_count: number
        }[]
      }
      get_student_savings_goals: {
        Args: { p_student_id: string }
        Returns: {
          achieved_at: string
          category: string
          created_at: string
          icon: string
          id: string
          notes: string
          status: string
          student_id: string
          target_amount: number
          target_date: string
          title: string
        }[]
      }
      get_student_savings_goals_by_code: {
        Args: { p_code: string }
        Returns: {
          achieved_at: string
          category: string
          created_at: string
          icon: string
          id: string
          notes: string
          status: string
          student_id: string
          target_amount: number
          target_date: string
          title: string
        }[]
      }
      get_student_virtue_profile: {
        Args: { p_academic_year?: string; p_student_id: string }
        Returns: {
          academic_year: string
          class_name: string
          deeds_count: number
          full_name: string
          honor_xp: number
          pending_points: number
          photo_url: string
          pillar_counts: Json
          pillar_scores: Json
          recent_deeds: Json
          redeemable_points: number
          room: string
          spent_points: number
          student_id: string
        }[]
      }
      get_subject_leaderboard: {
        Args: {
          p_limit?: number
          p_student_code?: string
          p_subject_key: string
        }
        Returns: {
          class_label: string
          display_name: string
          is_me: boolean
          photo_url: string
          rank: number
          student_id: string
          xp: number
        }[]
      }
      get_thai_vocab_catalog: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_thai_vocab_categories_only: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_thai_vocab_class_missed: {
        Args: { p_class: string; p_limit?: number }
        Returns: Json
      }
      get_thai_vocab_missed: { Args: { p_student_id: string }; Returns: Json }
      get_thai_vocab_missed_by_code: {
        Args: { p_student_code: string }
        Returns: Json
      }
      get_thai_vocab_missed_report: {
        Args: { p_student_id: string }
        Returns: Json
      }
      get_thai_vocab_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      get_thai_vocab_words: { Args: { p_category_slug: string }; Returns: Json }
      get_top_heroes: {
        Args: {
          limit_val?: number
          p_academic_year?: string
          p_semester?: string
        }
        Returns: {
          available_points: number
          class: string
          deeds_count: number
          name: string
          photo_url: string
          student_id: string
          total_xp: number
        }[]
      }
      get_top_heroes_enriched: {
        Args: { p_academic_year?: string; p_limit?: number }
        Returns: {
          class_name: string
          deeds_count: number
          full_name: string
          honor_xp: number
          photo_url: string
          pillar_scores: Json
          redeemable_points: number
          student_id: string
        }[]
      }
      get_training_public_aggregate: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_versus_head_to_head: {
        Args: { p_a: string; p_b: string }
        Returns: {
          losses: number
          matches: number
          wins: number
        }[]
      }
      get_versus_match_log: {
        Args: { p_days?: number; p_limit?: number }
        Returns: {
          finished_at: string
          game_slug: string
          match_id: string
          player_count: number
          standings: Json
          title: string
        }[]
      }
      get_versus_overview: { Args: { p_days?: number }; Returns: Json }
      get_versus_student_leaderboard: {
        Args: { p_class?: string; p_days?: number; p_limit?: number }
        Returns: {
          class: string
          last_played: string
          losses: number
          matches: number
          name: string
          photo_url: string
          student_id: string
          win_rate: number
          wins: number
        }[]
      }
      get_waste_bank_public_results: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_weekly_xp_leaderboard: {
        Args: { p_limit?: number; p_student_code?: string }
        Returns: {
          class_label: string
          display_name: string
          is_me: boolean
          photo_url: string
          rank: number
          student_id: string
          weekly_plays: number
          weekly_xp: number
        }[]
      }
      grade_from_class: { Args: { p_class: string }; Returns: string }
      has_menu_permission: { Args: { menu_id: string }; Returns: boolean }
      increment_ehi_download: { Args: { p_id: string }; Returns: undefined }
      increment_ehi_view: { Args: { p_id: string }; Returns: undefined }
      increment_news_view: { Args: { news_id: string }; Returns: undefined }
      indicator_coverage_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      indicator_soft_gap_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      initialize_integrated_plan: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      insert_conduct_scores_bulk: {
        Args: { p_records: Json }
        Returns: undefined
      }
      integrated_plan_pin_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      interact_student_pet: {
        Args: { p_action: string; p_student_code: string }
        Returns: Json
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_my_student: { Args: { student_uuid: string }; Returns: boolean }
      is_teacher: { Args: Record<PropertyKey, never>; Returns: boolean }
      line_ids_for_users: {
        Args: { p_user_ids: string[] }
        Returns: {
          line_user_id: string
          user_id: string
        }[]
      }
      list_research_studies_for_game: {
        Args: { p_class_name?: string; p_game_slug: string }
        Returns: Json
      }
      list_research_studies_public: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      log_data_access: {
        Args: {
          p_action: string
          p_details?: Json
          p_resource_id?: string
          p_resource_type: string
          p_subject_student_id?: string
          p_subject_user_id?: string
        }
        Returns: string
      }
      lookup_savings_balance: {
        Args: { p_code: string }
        Returns: {
          class_name: string
          current_balance: number
          full_name: string
          photo_url: string
          student_id: string
        }[]
      }
      lookup_student_balance: {
        Args: { p_code: string }
        Returns: {
          class_name: string
          full_name: string
          photo_url: string
          student_id: string
          virtue_academic_year: string
          virtue_points_available: number
          virtue_points_earned: number
          virtue_points_spent: number
          waste_points_available: number
          waste_points_earned: number
          waste_points_pending: number
          waste_points_spent: number
        }[]
      }
      lookup_student_for_game: {
        Args: { p_student_code: string }
        Returns: {
          class_label: string
          display_name: string
          id: string
          photo_url: string
        }[]
      }
      lookup_student_reading: {
        Args: { p_code: string }
        Returns: {
          class_name: string
          full_name: string
          photo_url: string
          reading_tier: string
          student_code: string
          student_id: string
          total_books: number
          total_pages: number
          total_points: number
        }[]
      }
      map_conduct_category_to_pillar: {
        Args: { p_category: string }
        Returns: string
      }
      my_children: {
        Args: Record<PropertyKey, never>
        Returns: {
          class: string
          class_number: number
          id: string
          is_primary: boolean
          name: string
          photo_url: string
          room: string
          student_code: string
        }[]
      }
      my_mastery: { Args: { p_student_code: string }; Returns: Json }
      next_incoming_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      next_outgoing_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      parents_of_student: {
        Args: { p_student_id: string }
        Returns: {
          user_id: string
        }[]
      }
      parents_of_students: {
        Args: { p_student_ids: string[] }
        Returns: {
          student_id: string
          user_id: string
        }[]
      }
      pet_friendship_level: { Args: { p_bond_xp: number }; Returns: Json }
      push_game_session_to_score_records: {
        Args: {
          p_academic_year: string
          p_max_score: number
          p_normalized_score: number
          p_score_type: string
          p_semester: string
          p_session_id: string
        }
        Returns: string
      }
      recommend_games: {
        Args: { p_limit?: number; p_student_code: string }
        Returns: Json
      }
      recommend_media: {
        Args: { p_limit?: number; p_student_code: string }
        Returns: Json
      }
      recompute_online_match: {
        Args: { p_match_id: string }
        Returns: undefined
      }
      recompute_versus_match: {
        Args: { p_match_id: string }
        Returns: undefined
      }
      record_batch_savings_deposits: {
        Args: {
          p_academic_year?: string
          p_deposits: Json
          p_notes?: string
          p_recorded_by?: string
          p_recorded_by_administrator_id?: string
          p_recorded_by_staff_id?: string
          p_semester?: string
          p_transaction_date?: string
        }
        Returns: {
          failed_count: number
          success_count: number
          total_amount: number
        }[]
      }
      record_classroom_board_quiz_round: {
        Args: {
          p_entries: Json
          p_media_slug: string
          p_question_key: string
          p_round_id: string
        }
        Returns: {
          best_streak: number
          correct_count: number
          current_streak: number
          last_delta: number
          questions_answered: number
          student_id: string
          total_points: number
          wrong_count: number
        }[]
      }
      record_classroom_competition_attempt: {
        Args: {
          p_competition_id: string
          p_device_id: string
          p_idempotency_key: string
          p_is_correct: boolean
          p_question_id: string
          p_response: Json
          p_team_id: string
        }
        Returns: Json
      }
      record_game_session: {
        Args: {
          p_duration_sec?: number
          p_game_slug: string
          p_metadata?: Json
          p_mode?: string
          p_research_study_id?: string
          p_score: number
          p_student_code: string
        }
        Returns: Json
      }
      record_reading_entry: {
        Args: {
          p_book_author?: string
          p_book_category?: string
          p_book_title: string
          p_code: string
          p_pages_read?: number
          p_rating?: number
          p_recorded_by?: string
          p_recorded_by_staff_id?: string
          p_summary_notes?: string
        }
        Returns: string
      }
      record_savings_transaction: {
        Args: {
          p_academic_year?: string
          p_amount: number
          p_notes?: string
          p_recorded_by?: string
          p_recorded_by_administrator_id?: string
          p_recorded_by_staff_id?: string
          p_semester?: string
          p_student_id: string
          p_transaction_date?: string
          p_transaction_type: string
        }
        Returns: {
          balance_after: number
          transaction_id: string
        }[]
      }
      record_vocab_missed_indicators: {
        Args: { p_indicator_codes: Json; p_student_id: string }
        Returns: number
      }
      record_vocab_missed_indicators_by_code: {
        Args: { p_indicator_codes: Json; p_student_code: string }
        Returns: number
      }
      record_waste_lucky_spin: {
        Args: {
          p_bonus_points: number
          p_recorded_by?: string
          p_spin_result: string
          p_student_class: string
          p_student_id: string
          p_student_name: string
          p_transaction_id: string
        }
        Returns: string
      }
      redeem_classroom_privilege: {
        Args: {
          p_academic_year?: string
          p_privilege_id: string
          p_semester?: string
          p_student_code?: string
          p_student_id: string
        }
        Returns: string
      }
      refresh_game_score_baseline: {
        Args: { p_game_slug: string }
        Returns: undefined
      }
      reject_reward_claim: {
        Args: { p_claim_id: string; p_reason?: string }
        Returns: undefined
      }
      reject_supply_request: {
        Args: { p_request_id: string; p_review_note?: string }
        Returns: {
          created_at: string
          id: string
          item_id: string
          purpose: string | null
          quantity: number
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          staff_id: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "supply_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reset_classroom_board_quiz_scores: {
        Args: { p_class?: string; p_media_slug?: string }
        Returns: number
      }
      reset_research_student_scores: {
        Args: { p_student_id: string; p_study_id: string }
        Returns: Json
      }
      resolve_student_by_code: {
        Args: { p_student_code: string }
        Returns: {
          class: string
          class_number: number
          id: string
          is_active: boolean
          name: string
          photo_url: string
          room: string
          student_code: string
        }[]
      }
      return_supply_request: {
        Args: { p_request_id: string; p_review_note?: string }
        Returns: {
          created_at: string
          id: string
          item_id: string
          purpose: string | null
          quantity: number
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          staff_id: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "supply_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_pixel_forest_rpg_state: {
        Args: {
          p_events?: Json
          p_expected_version: number
          p_idempotency_key: string
          p_state: Json
          p_student_code: string
        }
        Returns: Json
      }
      set_game_indicators: {
        Args: { p_edu_hub_item_id: string; p_indicator_ids: string[] }
        Returns: undefined
      }
      set_integrated_plan_pin: { Args: { p_pin: string }; Returns: undefined }
      set_lesson_plan_indicators: {
        Args: { p_indicator_ids: string[]; p_lesson_plan_id: string }
        Returns: undefined
      }
      set_student_pet_nickname: {
        Args: { p_nickname: string; p_pet_code: string; p_student_code: string }
        Returns: Json
      }
      subject_key_from_folder: { Args: { p_subject: string }; Returns: string }
      subject_keys: { Args: { p_subject: string }; Returns: string[] }
      submit_daily_challenge_score: {
        Args: {
          p_correct: number
          p_duration_sec?: number
          p_game_slug: string
          p_score: number
          p_student_code: string
          p_total?: number
        }
        Returns: {
          challenge_date: string
          correct_count: number
          score: number
          was_first: boolean
        }[]
      }
      undo_classroom_board_quiz_round: {
        Args: { p_round_id: string }
        Returns: number
      }
      update_multiply_race_mastery: {
        Args: { p_per_table: Json; p_student_code: string }
        Returns: undefined
      }
      update_savings_goal_status: {
        Args: { p_goal_id: string; p_status: string; p_student_code?: string }
        Returns: boolean
      }
      update_savings_transaction: {
        Args: {
          p_amount?: number
          p_notes?: string
          p_transaction_date?: string
          p_transaction_id: string
          p_transaction_type?: string
        }
        Returns: {
          balance_after: number
          transaction_id: string
        }[]
      }
      upsert_thai_vocab_missed: {
        Args: { p_category_slug: string; p_student_id: string; p_words: Json }
        Returns: number
      }
      upsert_thai_vocab_missed_by_code: {
        Args: { p_category_slug: string; p_student_code: string; p_words: Json }
        Returns: number
      }
      verify_integrated_plan_pin: { Args: { p_pin: string }; Returns: Json }
    }
    Enums: {
      classroom_competition_device_status:
        | "pending"
        | "approved"
        | "rejected"
        | "revoked"
      classroom_competition_outcome: "winner" | "loser"
      classroom_competition_status:
        | "draft"
        | "waiting_devices"
        | "live"
        | "paused"
        | "tiebreak"
        | "finished"
        | "cancelled"
      edu_hub_item_type: "file" | "link" | "youtube" | "text"
      reward_claim_status: "pending" | "approved" | "rejected"
      user_role: "admin" | "teacher" | "viewer" | "parent"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      classroom_competition_device_status: [
        "pending",
        "approved",
        "rejected",
        "revoked",
      ],
      classroom_competition_outcome: ["winner", "loser"],
      classroom_competition_status: [
        "draft",
        "waiting_devices",
        "live",
        "paused",
        "tiebreak",
        "finished",
        "cancelled",
      ],
      edu_hub_item_type: ["file", "link", "youtube", "text"],
      reward_claim_status: ["pending", "approved", "rejected"],
      user_role: ["admin", "teacher", "viewer", "parent"],
    },
  },
} as const
