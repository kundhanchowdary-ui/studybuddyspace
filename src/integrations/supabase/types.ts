export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      ai_usage_daily: {
        Row: {
          estimated_cost_microusd: number;
          estimated_tokens: number;
          request_count: number;
          updated_at: string;
          usage_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          estimated_cost_microusd?: number;
          estimated_tokens?: number;
          request_count?: number;
          updated_at?: string;
          usage_date?: string;
          user_id: string;
        };
        Update: {
          estimated_cost_microusd?: number;
          estimated_tokens?: number;
          request_count?: number;
          updated_at?: string;
          usage_date?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_usage_daily_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      app_config: {
        Row: {
          force_update: boolean;
          latest_version: string;
          min_version: string;
          platform: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          force_update?: boolean;
          latest_version?: string;
          min_version?: string;
          platform: string;
          updated_at?: string;
        };
        Update: {
          force_update?: boolean;
          latest_version?: string;
          min_version?: string;
          platform?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      background_jobs: {
        Row: {
          attempts: number;
          created_at: string;
          id: string;
          job_type: string;
          last_error: string | null;
          max_attempts: number;
          next_run_at: string;
          payload_json: NonNullable<Json>;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          created_at?: string;
          id?: string;
          job_type: string;
          last_error?: string | null;
          max_attempts?: number;
          next_run_at?: string;
          payload_json?: NonNullable<Json>;
          status?: string;
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          id?: string;
          job_type?: string;
          last_error?: string | null;
          max_attempts?: number;
          next_run_at?: string;
          payload_json?: NonNullable<Json>;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      code_notebooks: {
        Row: {
          cells_json: NonNullable<Json>;
          created_at: string;
          id: string;
          language: string;
          room_id: string | null;
          subject: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cells_json?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          language?: string;
          room_id?: string | null;
          subject?: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          cells_json?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          language?: string;
          room_id?: string | null;
          subject?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "code_notebooks_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "study_rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "code_notebooks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      contact_inquiries: {
        Row: {
          category: string;
          created_at: string;
          email: string;
          id: string;
          ip_hash: string;
          message: string;
          name: string;
          request_id: string;
          subject: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          email: string;
          id?: string;
          ip_hash: string;
          message: string;
          name: string;
          request_id: string;
          subject: string;
          user_id?: string | null;
        };
        Update: {
          category?: string;
          created_at?: string;
          email?: string;
          id?: string;
          ip_hash?: string;
          message?: string;
          name?: string;
          request_id?: string;
          subject?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      course_enrollments: {
        Row: {
          completed_lesson_ids: NonNullable<Json>;
          course_id: string;
          progress_pct: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_lesson_ids?: NonNullable<Json>;
          course_id: string;
          progress_pct?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          completed_lesson_ids?: NonNullable<Json>;
          course_id?: string;
          progress_pct?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_enrollments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          class_level: string | null;
          created_at: string;
          created_by: string;
          description: string | null;
          difficulty: string;
          id: string;
          is_published: boolean;
          modules_json: NonNullable<Json>;
          stream_or_course: string | null;
          subject: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          class_level?: string | null;
          created_at?: string;
          created_by: string;
          description?: string | null;
          difficulty?: string;
          id?: string;
          is_published?: boolean;
          modules_json?: NonNullable<Json>;
          stream_or_course?: string | null;
          subject?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          class_level?: string | null;
          created_at?: string;
          created_by?: string;
          description?: string | null;
          difficulty?: string;
          id?: string;
          is_published?: boolean;
          modules_json?: NonNullable<Json>;
          stream_or_course?: string | null;
          subject?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "courses_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      device_tokens: {
        Row: {
          app_version: string | null;
          id: string;
          platform: string;
          token: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          app_version?: string | null;
          id?: string;
          platform: string;
          token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          app_version?: string | null;
          id?: string;
          platform?: string;
          token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "device_tokens_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      discount_codes: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          expires_at: string | null;
          max_redemptions: number | null;
          percent_off: number;
          redemptions: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          expires_at?: string | null;
          max_redemptions?: number | null;
          percent_off: number;
          redemptions?: number;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          expires_at?: string | null;
          max_redemptions?: number | null;
          percent_off?: number;
          redemptions?: number;
        };
        Relationships: [];
      };
      focus_sessions: {
        Row: {
          chapter: string | null;
          completed_at: string;
          duration_minutes: number;
          id: string;
          subject: string | null;
          user_id: string;
          xp_earned: number;
        };
        ComputedFields: never;
        Insert: {
          chapter?: string | null;
          completed_at?: string;
          duration_minutes: number;
          id?: string;
          subject?: string | null;
          user_id: string;
          xp_earned?: number;
        };
        Update: {
          chapter?: string | null;
          completed_at?: string;
          duration_minutes?: number;
          id?: string;
          subject?: string | null;
          user_id?: string;
          xp_earned?: number;
        };
        Relationships: [
          {
            foreignKeyName: "focus_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pricing_plans: {
        Row: {
          active: boolean;
          billing_period: string;
          code: string;
          created_at: string;
          daily_ai_limit: number;
          features_json: NonNullable<Json>;
          max_cloud_storage_mb: number;
          name: string;
          price_inr_paise: number;
          price_usd_cents: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          billing_period: string;
          code: string;
          created_at?: string;
          daily_ai_limit?: number;
          features_json?: NonNullable<Json>;
          max_cloud_storage_mb?: number;
          name: string;
          price_inr_paise: number;
          price_usd_cents: number;
        };
        Update: {
          active?: boolean;
          billing_period?: string;
          code?: string;
          created_at?: string;
          daily_ai_limit?: number;
          features_json?: NonNullable<Json>;
          max_cloud_storage_mb?: number;
          name?: string;
          price_inr_paise?: number;
          price_usd_cents?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          board: string | null;
          class_level: string | null;
          created_at: string;
          current_streak: number;
          display_name: string;
          id: string;
          is_online: boolean;
          last_study_date: string | null;
          level: number;
          longest_streak: number;
          onboarded: boolean;
          role: string;
          stream_or_course: string | null;
          study_preferences: NonNullable<Json>;
          total_focus_minutes: number;
          updated_at: string;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          board?: string | null;
          class_level?: string | null;
          created_at?: string;
          current_streak?: number;
          display_name?: string;
          id: string;
          is_online?: boolean;
          last_study_date?: string | null;
          level?: number;
          longest_streak?: number;
          onboarded?: boolean;
          role?: string;
          stream_or_course?: string | null;
          study_preferences?: NonNullable<Json>;
          total_focus_minutes?: number;
          updated_at?: string;
          xp?: number;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          board?: string | null;
          class_level?: string | null;
          created_at?: string;
          current_streak?: number;
          display_name?: string;
          id?: string;
          is_online?: boolean;
          last_study_date?: string | null;
          level?: number;
          longest_streak?: number;
          onboarded?: boolean;
          role?: string;
          stream_or_course?: string | null;
          study_preferences?: NonNullable<Json>;
          total_focus_minutes?: number;
          updated_at?: string;
          xp?: number;
        };
        Relationships: [];
      };
      rate_limit_buckets: {
        Row: {
          bucket_key: string;
          count: number;
          window_reset_at: string;
        };
        ComputedFields: never;
        Insert: {
          bucket_key: string;
          count?: number;
          window_reset_at: string;
        };
        Update: {
          bucket_key?: string;
          count?: number;
          window_reset_at?: string;
        };
        Relationships: [];
      };
      room_attendance: {
        Row: {
          checked_in_at: string;
          id: string;
          room_id: string;
          session_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          checked_in_at?: string;
          id?: string;
          room_id: string;
          session_date?: string;
          user_id: string;
        };
        Update: {
          checked_in_at?: string;
          id?: string;
          room_id?: string;
          session_date?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "room_attendance_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "study_rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_attendance_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      room_messages: {
        Row: {
          created_at: string;
          id: string;
          message: string;
          message_type: string;
          room_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          message: string;
          message_type?: string;
          room_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          message?: string;
          message_type?: string;
          room_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "room_messages_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "study_rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      room_poll_votes: {
        Row: {
          option_index: number;
          poll_id: string;
          user_id: string;
          voted_at: string;
        };
        ComputedFields: never;
        Insert: {
          option_index: number;
          poll_id: string;
          user_id: string;
          voted_at?: string;
        };
        Update: {
          option_index?: number;
          poll_id?: string;
          user_id?: string;
          voted_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "room_poll_votes_poll_id_fkey";
            columns: ["poll_id"];
            isOneToOne: false;
            referencedRelation: "room_polls";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_poll_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      room_polls: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          is_open: boolean;
          options_json: NonNullable<Json>;
          question: string;
          room_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          is_open?: boolean;
          options_json?: NonNullable<Json>;
          question: string;
          room_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          is_open?: boolean;
          options_json?: NonNullable<Json>;
          question?: string;
          room_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "room_polls_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_polls_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "study_rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      room_resources: {
        Row: {
          content_md: string | null;
          created_at: string;
          created_by: string;
          id: string;
          resource_type: string;
          room_id: string;
          title: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          content_md?: string | null;
          created_at?: string;
          created_by: string;
          id?: string;
          resource_type?: string;
          room_id: string;
          title: string;
          url?: string | null;
        };
        Update: {
          content_md?: string | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          resource_type?: string;
          room_id?: string;
          title?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "room_resources_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_resources_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "study_rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      room_work_progress: {
        Row: {
          completed: boolean;
          id: string;
          progress_pct: number;
          room_id: string;
          submission_note: string | null;
          updated_at: string;
          user_id: string;
          work_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed?: boolean;
          id?: string;
          progress_pct?: number;
          room_id: string;
          submission_note?: string | null;
          updated_at?: string;
          user_id: string;
          work_id: string;
        };
        Update: {
          completed?: boolean;
          id?: string;
          progress_pct?: number;
          room_id?: string;
          submission_note?: string | null;
          updated_at?: string;
          user_id?: string;
          work_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "room_work_progress_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "study_rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_work_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_work_progress_work_id_fkey";
            columns: ["work_id"];
            isOneToOne: false;
            referencedRelation: "room_works";
            referencedColumns: ["id"];
          },
        ];
      };
      room_works: {
        Row: {
          created_at: string;
          created_by: string;
          description: string | null;
          due_date: string | null;
          id: string;
          room_id: string;
          title: string;
          work_type: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          room_id: string;
          title: string;
          work_type?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          room_id?: string;
          title?: string;
          work_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "room_works_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_works_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "study_rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      security_alerts: {
        Row: {
          acknowledged: boolean;
          alert_type: string;
          created_at: string;
          details_json: NonNullable<Json>;
          id: string;
          ip_hash: string | null;
          severity: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          acknowledged?: boolean;
          alert_type: string;
          created_at?: string;
          details_json?: NonNullable<Json>;
          id?: string;
          ip_hash?: string | null;
          severity: string;
          user_id?: string | null;
        };
        Update: {
          acknowledged?: boolean;
          alert_type?: string;
          created_at?: string;
          details_json?: NonNullable<Json>;
          id?: string;
          ip_hash?: string | null;
          severity?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      security_events: {
        Row: {
          created_at: string;
          event_type: string;
          id: string;
          ip_hash: string | null;
          meta_json: NonNullable<Json>;
          request_id: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_type: string;
          id?: string;
          ip_hash?: string | null;
          meta_json?: NonNullable<Json>;
          request_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          id?: string;
          ip_hash?: string | null;
          meta_json?: NonNullable<Json>;
          request_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "security_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      struggles: {
        Row: {
          chapter: string;
          class_level: string | null;
          created_at: string;
          id: string;
          message: string | null;
          resolved: boolean;
          subject: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          chapter: string;
          class_level?: string | null;
          created_at?: string;
          id?: string;
          message?: string | null;
          resolved?: boolean;
          subject: string;
          user_id: string;
        };
        Update: {
          chapter?: string;
          class_level?: string | null;
          created_at?: string;
          id?: string;
          message?: string | null;
          resolved?: boolean;
          subject?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "struggles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      study_room_members: {
        Row: {
          hand_raised: boolean;
          id: string;
          joined_at: string;
          role: string;
          room_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          hand_raised?: boolean;
          id?: string;
          joined_at?: string;
          role?: string;
          room_id: string;
          user_id: string;
        };
        Update: {
          hand_raised?: boolean;
          id?: string;
          joined_at?: string;
          role?: string;
          room_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "study_room_members_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "study_rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_room_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      study_rooms: {
        Row: {
          class_level: string | null;
          created_at: string;
          created_by: string;
          description: string | null;
          id: string;
          join_code: string;
          meeting_url: string | null;
          pinned_notice: string | null;
          room_type: string;
          subject: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          class_level?: string | null;
          created_at?: string;
          created_by: string;
          description?: string | null;
          id?: string;
          join_code?: string;
          meeting_url?: string | null;
          pinned_notice?: string | null;
          room_type?: string;
          subject?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          class_level?: string | null;
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          join_code?: string;
          meeting_url?: string | null;
          pinned_notice?: string | null;
          room_type?: string;
          subject?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "study_rooms_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          amount_paid_minor: number;
          created_at: string;
          currency: string;
          current_period_end: string | null;
          discount_code: string | null;
          id: string;
          plan_code: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_paid_minor?: number;
          created_at?: string;
          currency?: string;
          current_period_end?: string | null;
          discount_code?: string | null;
          id?: string;
          plan_code: string;
          status: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount_paid_minor?: number;
          created_at?: string;
          currency?: string;
          current_period_end?: string | null;
          discount_code?: string | null;
          id?: string;
          plan_code?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_discount_code_fkey";
            columns: ["discount_code"];
            isOneToOne: false;
            referencedRelation: "discount_codes";
            referencedColumns: ["code"];
          },
          {
            foreignKeyName: "subscriptions_plan_code_fkey";
            columns: ["plan_code"];
            isOneToOne: false;
            referencedRelation: "pricing_plans";
            referencedColumns: ["code"];
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      uploaded_files: {
        Row: {
          created_at: string;
          file_name: string;
          id: string;
          mime_type: string;
          scan_status: string;
          size_bytes: number;
          storage_path: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          file_name: string;
          id?: string;
          mime_type: string;
          scan_status?: string;
          size_bytes: number;
          storage_path: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          file_name?: string;
          id?: string;
          mime_type?: string;
          scan_status?: string;
          size_bytes?: number;
          storage_path?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "uploaded_files_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_badges: {
        Row: {
          badge_code: string;
          earned_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          badge_code: string;
          earned_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          badge_code?: string;
          earned_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_badges_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_sessions: {
        Row: {
          created_at: string;
          id: string;
          ip_hash: string;
          last_active_at: string;
          token_hash: string;
          user_agent: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          ip_hash: string;
          last_active_at?: string;
          token_hash: string;
          user_agent?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          ip_hash?: string;
          last_active_at?: string;
          token_hash?: string;
          user_agent?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_subjects: {
        Row: {
          created_at: string;
          current_chapter: string | null;
          id: string;
          subject: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          current_chapter?: string | null;
          id?: string;
          subject: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          current_chapter?: string | null;
          id?: string;
          subject?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_subjects_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      check_and_increment_ai_usage: {
        Args: {
          p_cost_microusd?: number;
          p_daily_limit: number;
          p_tokens?: number;
          p_user_id: string;
        };
        Returns: {
          allowed: boolean;
          daily_limit: number;
          used_today: number;
        }[];
      };
      consume_rate_limit: {
        Args: { p_bucket_key: string; p_limit: number; p_window_seconds: number };
        Returns: {
          allowed: boolean;
          remaining: number;
          retry_after_seconds: number;
        }[];
      };
      evaluate_security_alerts: {
        Args: { p_event_type: string; p_ip_hash: string; p_user_id?: string };
        Returns: undefined;
      };
      is_room_admin: { Args: { p_room_id: string; p_user_id: string }; Returns: boolean };
      is_room_member: { Args: { p_room_id: string; p_user_id: string }; Returns: boolean };
      is_room_staff: { Args: { p_room_id: string; p_user_id: string }; Returns: boolean };
      join_room_by_code: { Args: { p_code: string }; Returns: string };
      purge_expired_security_events: { Args: { p_retention_days?: number }; Returns: number };
      record_focus_session: {
        Args: {
          p_chapter: string;
          p_duration_minutes: number;
          p_subject: string;
          p_user_id: string;
        };
        Returns: {
          new_level: number;
          new_streak: number;
          new_xp: number;
          session_id: string;
          xp_earned: number;
        }[];
      };
      register_user_session: {
        Args: {
          p_ip_hash: string;
          p_max_concurrent?: number;
          p_token_hash: string;
          p_user_agent?: string;
          p_user_id: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
