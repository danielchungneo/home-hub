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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          created_at: string
          date: string
          distance_mi: number | null
          external_id: string | null
          feel: string | null
          id: string
          kind: string
          member_id: string
          minutes: number
          plan_part: string | null
          source: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          distance_mi?: number | null
          external_id?: string | null
          feel?: string | null
          id?: string
          kind: string
          member_id: string
          minutes: number
          plan_part?: string | null
          source?: string
          title: string
        }
        Update: {
          created_at?: string
          date?: string
          distance_mi?: number | null
          external_id?: string | null
          feel?: string | null
          id?: string
          kind?: string
          member_id?: string
          minutes?: number
          plan_part?: string | null
          source?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      athlete_profiles: {
        Row: {
          coach_enabled: boolean
          days_per_week: number | null
          easy_pace: string | null
          equipment: string[] | null
          goals: string | null
          limitations: string | null
          member_id: string
          preferred_cardio: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coach_enabled?: boolean
          days_per_week?: number | null
          easy_pace?: string | null
          equipment?: string[] | null
          goals?: string | null
          limitations?: string | null
          member_id: string
          preferred_cardio?: string[] | null
          updated_at?: string
        }
        Update: {
          coach_enabled?: boolean
          days_per_week?: number | null
          easy_pace?: string | null
          equipment?: string[] | null
          goals?: string | null
          limitations?: string | null
          member_id?: string
          preferred_cardio?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "athlete_profiles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      bathroom_doodles: {
        Row: {
          comment: string | null
          created_at: string
          household_id: string
          id: string
          image_path: string
          kiosk_seen_at: string | null
          rating: number
          signature: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          household_id?: string
          id?: string
          image_path: string
          kiosk_seen_at?: string | null
          rating: number
          signature: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          household_id?: string
          id?: string
          image_path?: string
          kiosk_seen_at?: string | null
          rating?: number
          signature?: string
        }
        Relationships: [
          {
            foreignKeyName: "bathroom_doodles_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      bathroom_game_turns: {
        Row: {
          contribution_type: string
          created_at: string
          display_name: string
          drawing_image_path: string | null
          game_id: string
          guest_id: string
          id: string
          idempotency_key: string
          section: string | null
          text_content: string | null
          turn_index: number
        }
        ComputedFields: never
        Insert: {
          contribution_type: string
          created_at?: string
          display_name: string
          drawing_image_path?: string | null
          game_id: string
          guest_id: string
          id?: string
          idempotency_key: string
          section?: string | null
          text_content?: string | null
          turn_index: number
        }
        Update: {
          contribution_type?: string
          created_at?: string
          display_name?: string
          drawing_image_path?: string | null
          game_id?: string
          guest_id?: string
          id?: string
          idempotency_key?: string
          section?: string | null
          text_content?: string | null
          turn_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "bathroom_game_turns_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "bathroom_games"
            referencedColumns: ["id"]
          },
        ]
      }
      bathroom_games: {
        Row: {
          completed_at: string | null
          composite_image_path: string | null
          created_at: string
          current_turn: number
          household_id: string
          id: string
          kiosk_seen_at: string | null
          status: string
          total_turns: number
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          composite_image_path?: string | null
          created_at?: string
          current_turn?: number
          household_id?: string
          id?: string
          kiosk_seen_at?: string | null
          status?: string
          total_turns: number
          type: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          composite_image_path?: string | null
          created_at?: string
          current_turn?: number
          household_id?: string
          id?: string
          kiosk_seen_at?: string | null
          status?: string
          total_turns?: number
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bathroom_games_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      bathroom_guests: {
        Row: {
          created_at: string
          display_name: string
          household_id: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          household_id?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          household_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bathroom_guests_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      bathroom_turn_reservations: {
        Row: {
          expires_at: string
          game_id: string
          guest_id: string
          renewed_at: string
          reservation_token: string
          turn_index: number
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          game_id: string
          guest_id: string
          renewed_at?: string
          reservation_token?: string
          turn_index: number
        }
        Update: {
          expires_at?: string
          game_id?: string
          guest_id?: string
          renewed_at?: string
          reservation_token?: string
          turn_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "bathroom_turn_reservations_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "bathroom_games"
            referencedColumns: ["id"]
          },
        ]
      }
      bounties: {
        Row: {
          claimed_at: string | null
          claimed_by: string | null
          created_at: string
          created_by: string | null
          due_day: number | null
          household_id: string
          id: string
          points: number
          template_id: string
          updated_at: string
          week_of: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          created_by?: string | null
          due_day?: number | null
          household_id?: string
          id?: string
          points: number
          template_id: string
          updated_at?: string
          week_of: string
        }
        Update: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          created_by?: string | null
          due_day?: number | null
          household_id?: string
          id?: string
          points?: number
          template_id?: string
          updated_at?: string
          week_of?: string
        }
        Relationships: [
          {
            foreignKeyName: "bounties_claimed_by_fkey"
            columns: ["claimed_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bounties_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bounties_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bounties_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "task_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_sources: {
        Row: {
          account_email: string | null
          color: Database["public"]["Enums"]["member_color"] | null
          created_at: string
          enabled: boolean
          external_id: string
          household_id: string
          id: string
          integration_id: string
          last_synced_at: string | null
          member_id: string | null
          name: string
          sync_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_email?: string | null
          color?: Database["public"]["Enums"]["member_color"] | null
          created_at?: string
          enabled?: boolean
          external_id: string
          household_id?: string
          id?: string
          integration_id: string
          last_synced_at?: string | null
          member_id?: string | null
          name: string
          sync_token?: string | null
          updated_at?: string
        }
        Update: {
          account_email?: string | null
          color?: Database["public"]["Enums"]["member_color"] | null
          created_at?: string
          enabled?: boolean
          external_id?: string
          household_id?: string
          id?: string
          integration_id?: string
          last_synced_at?: string | null
          member_id?: string | null
          name?: string
          sync_token?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_sources_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_sources_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "integrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_sources_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "strava_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_sources_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_plans: {
        Row: {
          created_at: string
          date: string
          direction: string | null
          member_id: string
          model: string
          plan: NonNullable<Json>
          signals: Json | null
          swap_reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          direction?: string | null
          member_id: string
          model: string
          plan: NonNullable<Json>
          signals?: Json | null
          swap_reason?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          direction?: string | null
          member_id?: string
          model?: string
          plan?: NonNullable<Json>
          signals?: Json | null
          swap_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coach_plans_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      coaster_claims: {
        Row: {
          count: number
          created_at: string
          entry_id: string
          id: string
          status: string
          team_name: string
        }
        ComputedFields: never
        Insert: {
          count: number
          created_at?: string
          entry_id: string
          id?: string
          status?: string
          team_name: string
        }
        Update: {
          count?: number
          created_at?: string
          entry_id?: string
          id?: string
          status?: string
          team_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "coaster_claims_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "leaderboard_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          all_day: boolean
          created_at: string
          ends_at: string
          external_id: string
          household_id: string
          id: string
          member_id: string | null
          source_id: string
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          created_at?: string
          ends_at: string
          external_id: string
          household_id?: string
          id?: string
          member_id?: string | null
          source_id: string
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          all_day?: boolean
          created_at?: string
          ends_at?: string
          external_id?: string
          household_id?: string
          id?: string
          member_id?: string | null
          source_id?: string
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "calendar_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      household_settings: {
        Row: {
          created_at: string
          household_id: string
          idle_minutes: number
          jukebox_kid_friendly: boolean
          kroger_location_id: string | null
          location_label: string | null
          location_zip: string | null
          parent_pin_hash: string
          pin_lock_minutes: number
          pin_protect_deletes: boolean
          pin_protect_rewards: boolean
          pin_protect_settings: boolean
          sleep_end: string
          sleep_start: string
          slide_seconds: number
          updated_at: string
          weather_units: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id?: string
          idle_minutes?: number
          jukebox_kid_friendly?: boolean
          kroger_location_id?: string | null
          location_label?: string | null
          location_zip?: string | null
          parent_pin_hash: string
          pin_lock_minutes?: number
          pin_protect_deletes?: boolean
          pin_protect_rewards?: boolean
          pin_protect_settings?: boolean
          sleep_end?: string
          sleep_start?: string
          slide_seconds?: number
          updated_at?: string
          weather_units?: string
        }
        Update: {
          created_at?: string
          household_id?: string
          idle_minutes?: number
          jukebox_kid_friendly?: boolean
          kroger_location_id?: string | null
          location_label?: string | null
          location_zip?: string | null
          parent_pin_hash?: string
          pin_lock_minutes?: number
          pin_protect_deletes?: boolean
          pin_protect_rewards?: boolean
          pin_protect_settings?: boolean
          sleep_end?: string
          sleep_start?: string
          slide_seconds?: number
          updated_at?: string
          weather_units?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_settings_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: true
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          bathroom_art_token: string
          created_at: string
          id: string
          import_token: string
          invite_code: string
          location_lat: number | null
          location_lon: number | null
          name: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bathroom_art_token?: string
          created_at?: string
          id?: string
          import_token?: string
          invite_code?: string
          location_lat?: number | null
          location_lon?: number | null
          name: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          bathroom_art_token?: string
          created_at?: string
          id?: string
          import_token?: string
          invite_code?: string
          location_lat?: number | null
          location_lon?: number | null
          name?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      hunt_checkins: {
        Row: {
          at: string
          player_id: string | null
          session_id: string
          step_n: number
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          player_id?: string | null
          session_id: string
          step_n: number
          tag_id: string
        }
        Update: {
          at?: string
          player_id?: string | null
          session_id?: string
          step_n?: number
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hunt_checkins_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "hunt_session_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hunt_checkins_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "hunt_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hunt_checkins_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "hunt_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      hunt_events: {
        Row: {
          at: string
          id: number
          kind: string
          player_id: string | null
          session_id: string
          step_n: number | null
          text: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: number
          kind: string
          player_id?: string | null
          session_id: string
          step_n?: number | null
          text: string
        }
        Update: {
          at?: string
          id?: number
          kind?: string
          player_id?: string | null
          session_id?: string
          step_n?: number | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "hunt_events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "hunt_session_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hunt_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "hunt_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      hunt_secrets: {
        Row: {
          final_code: string
          hunt_id: string
        }
        ComputedFields: never
        Insert: {
          final_code: string
          hunt_id: string
        }
        Update: {
          final_code?: string
          hunt_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hunt_secrets_hunt_id_fkey"
            columns: ["hunt_id"]
            isOneToOne: true
            referencedRelation: "hunts"
            referencedColumns: ["id"]
          },
        ]
      }
      hunt_session_players: {
        Row: {
          color: string
          device_token: string
          id: string
          joined_at: string
          name: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          color: string
          device_token: string
          id?: string
          joined_at?: string
          name: string
          session_id: string
        }
        Update: {
          color?: string
          device_token?: string
          id?: string
          joined_at?: string
          name?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hunt_session_players_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "hunt_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      hunt_sessions: {
        Row: {
          created_at: string
          hint_level: number
          hints_used: number
          household_id: string
          hunt_id: string
          id: string
          join_token: string
          paused_at: string | null
          paused_total: string
          phase: string | null
          started_at: string | null
          status: string
          step: number
          stopped_at: string | null
          updated_at: string
          hunt_elapsed_seconds: number | null
        }
        ComputedFields: "hunt_elapsed_seconds"
        Insert: {
          created_at?: string
          hint_level?: number
          hints_used?: number
          household_id?: string
          hunt_id: string
          id?: string
          join_token: string
          paused_at?: string | null
          paused_total?: string
          phase?: string | null
          started_at?: string | null
          status?: string
          step?: number
          stopped_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          hint_level?: number
          hints_used?: number
          household_id?: string
          hunt_id?: string
          id?: string
          join_token?: string
          paused_at?: string | null
          paused_total?: string
          phase?: string | null
          started_at?: string | null
          status?: string
          step?: number
          stopped_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hunt_sessions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hunt_sessions_hunt_id_fkey"
            columns: ["hunt_id"]
            isOneToOne: false
            referencedRelation: "hunts"
            referencedColumns: ["id"]
          },
        ]
      }
      hunt_steps: {
        Row: {
          beat: string
          clue: string
          clue_b: string | null
          config: NonNullable<Json>
          diff_hints: NonNullable<Json>
          hints: NonNullable<Json>
          hints_b: NonNullable<Json>
          hunt_id: string
          kind: string
          n: number
          play_hints: NonNullable<Json>
          short: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          beat?: string
          clue?: string
          clue_b?: string | null
          config?: NonNullable<Json>
          diff_hints?: NonNullable<Json>
          hints?: NonNullable<Json>
          hints_b?: NonNullable<Json>
          hunt_id: string
          kind: string
          n: number
          play_hints?: NonNullable<Json>
          short: string
          title: string
          type: string
        }
        Update: {
          beat?: string
          clue?: string
          clue_b?: string | null
          config?: NonNullable<Json>
          diff_hints?: NonNullable<Json>
          hints?: NonNullable<Json>
          hints_b?: NonNullable<Json>
          hunt_id?: string
          kind?: string
          n?: number
          play_hints?: NonNullable<Json>
          short?: string
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "hunt_steps_hunt_id_fkey"
            columns: ["hunt_id"]
            isOneToOne: false
            referencedRelation: "hunts"
            referencedColumns: ["id"]
          },
        ]
      }
      hunt_tags: {
        Row: {
          hunt_id: string
          id: string
          label: string
          letters4: string
          phase: string | null
          step_n: number | null
        }
        ComputedFields: never
        Insert: {
          hunt_id: string
          id: string
          label: string
          letters4: string
          phase?: string | null
          step_n?: number | null
        }
        Update: {
          hunt_id?: string
          id?: string
          label?: string
          letters4?: string
          phase?: string | null
          step_n?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hunt_tags_hunt_id_fkey"
            columns: ["hunt_id"]
            isOneToOne: false
            referencedRelation: "hunts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hunt_tags_hunt_id_step_n_fkey"
            columns: ["hunt_id", "step_n"]
            isOneToOne: false
            referencedRelation: "hunt_steps"
            referencedColumns: ["hunt_id", "n"]
          },
        ]
      }
      hunts: {
        Row: {
          blurb: string
          content: NonNullable<Json>
          created_at: string
          household_id: string
          id: string
          no: number
          slug: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          blurb?: string
          content?: NonNullable<Json>
          created_at?: string
          household_id?: string
          id?: string
          no: number
          slug: string
          status?: string
          title: string
        }
        Update: {
          blurb?: string
          content?: NonNullable<Json>
          created_at?: string
          household_id?: string
          id?: string
          no?: number
          slug?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "hunts_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          access_token: string | null
          account_key: string
          created_at: string
          expires_at: string | null
          household_id: string
          id: string
          meta: NonNullable<Json>
          provider: string
          refresh_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          account_key: string
          created_at?: string
          expires_at?: string | null
          household_id: string
          id?: string
          meta?: NonNullable<Json>
          provider: string
          refresh_token?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          account_key?: string
          created_at?: string
          expires_at?: string | null
          household_id?: string
          id?: string
          meta?: NonNullable<Json>
          provider?: string
          refresh_token?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrations_v2_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      jukebox_commands: {
        Row: {
          created_at: string
          created_by: string | null
          error: string | null
          household_id: string
          id: string
          payload: NonNullable<Json>
          speaker_id: string | null
          status: Database["public"]["Enums"]["jukebox_command_status"]
          type: Database["public"]["Enums"]["jukebox_command_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          error?: string | null
          household_id?: string
          id?: string
          payload?: NonNullable<Json>
          speaker_id?: string | null
          status?: Database["public"]["Enums"]["jukebox_command_status"]
          type: Database["public"]["Enums"]["jukebox_command_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          error?: string | null
          household_id?: string
          id?: string
          payload?: NonNullable<Json>
          speaker_id?: string | null
          status?: Database["public"]["Enums"]["jukebox_command_status"]
          type?: Database["public"]["Enums"]["jukebox_command_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jukebox_commands_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jukebox_commands_speaker_id_fkey"
            columns: ["speaker_id"]
            isOneToOne: false
            referencedRelation: "speakers"
            referencedColumns: ["id"]
          },
        ]
      }
      jukebox_favorites: {
        Row: {
          added_by: string | null
          album_title: string | null
          created_at: string
          duration_ms: number | null
          household_id: string
          id: string
          image_url: string | null
          is_owned: boolean | null
          kind: Database["public"]["Enums"]["jukebox_media_kind"]
          sort_order: number
          subtitle: string | null
          title: string
          track_count: number | null
          updated_at: string
          uri: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          album_title?: string | null
          created_at?: string
          duration_ms?: number | null
          household_id?: string
          id?: string
          image_url?: string | null
          is_owned?: boolean | null
          kind: Database["public"]["Enums"]["jukebox_media_kind"]
          sort_order?: number
          subtitle?: string | null
          title: string
          track_count?: number | null
          updated_at?: string
          uri: string
        }
        Update: {
          added_by?: string | null
          album_title?: string | null
          created_at?: string
          duration_ms?: number | null
          household_id?: string
          id?: string
          image_url?: string | null
          is_owned?: boolean | null
          kind?: Database["public"]["Enums"]["jukebox_media_kind"]
          sort_order?: number
          subtitle?: string | null
          title?: string
          track_count?: number | null
          updated_at?: string
          uri?: string
        }
        Relationships: [
          {
            foreignKeyName: "jukebox_favorites_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jukebox_favorites_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      jukebox_queue: {
        Row: {
          added_at: string
          added_by: string | null
          duration_ms: number | null
          household_id: string
          id: string
          image_url: string | null
          position: number
          spotify_uri: string
          subtitle: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          added_by?: string | null
          duration_ms?: number | null
          household_id?: string
          id?: string
          image_url?: string | null
          position: number
          spotify_uri: string
          subtitle?: string | null
          title: string
        }
        Update: {
          added_at?: string
          added_by?: string | null
          duration_ms?: number | null
          household_id?: string
          id?: string
          image_url?: string | null
          position?: number
          spotify_uri?: string
          subtitle?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "jukebox_queue_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jukebox_queue_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      jukebox_state: {
        Row: {
          duration_ms: number
          household_id: string
          is_playing: boolean
          now_playing: NonNullable<Json>
          progress_ms: number
          recent: NonNullable<Json>
          repeat: string
          shuffle: boolean
          speaker_id: string | null
          updated_at: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number
          household_id: string
          is_playing?: boolean
          now_playing?: NonNullable<Json>
          progress_ms?: number
          recent?: NonNullable<Json>
          repeat?: string
          shuffle?: boolean
          speaker_id?: string | null
          updated_at?: string
          volume?: number
        }
        Update: {
          duration_ms?: number
          household_id?: string
          is_playing?: boolean
          now_playing?: NonNullable<Json>
          progress_ms?: number
          recent?: NonNullable<Json>
          repeat?: string
          shuffle?: boolean
          speaker_id?: string | null
          updated_at?: string
          volume?: number
        }
        Relationships: [
          {
            foreignKeyName: "jukebox_state_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: true
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jukebox_state_speaker_id_fkey"
            columns: ["speaker_id"]
            isOneToOne: false
            referencedRelation: "speakers"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard_entries: {
        Row: {
          finished_at: string
          hunt_id: string
          id: string
          seconds: number
          session_id: string
          team_name: string
        }
        ComputedFields: never
        Insert: {
          finished_at: string
          hunt_id: string
          id?: string
          seconds: number
          session_id: string
          team_name: string
        }
        Update: {
          finished_at?: string
          hunt_id?: string
          id?: string
          seconds?: number
          session_id?: string
          team_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "leaderboard_entries_hunt_id_fkey"
            columns: ["hunt_id"]
            isOneToOne: false
            referencedRelation: "hunts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leaderboard_entries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "hunt_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      list_items: {
        Row: {
          assignee_id: string | null
          category: string | null
          checked_at: string | null
          created_at: string
          household_id: string
          id: string
          list_id: string
          quantity: string | null
          sort_order: number
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          category?: string | null
          checked_at?: string | null
          created_at?: string
          household_id?: string
          id?: string
          list_id: string
          quantity?: string | null
          sort_order?: number
          text: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          category?: string | null
          checked_at?: string | null
          created_at?: string
          household_id?: string
          id?: string
          list_id?: string
          quantity?: string | null
          sort_order?: number
          text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_items_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
        ]
      }
      list_share_tokens: {
        Row: {
          created_at: string
          expires_at: string
          household_id: string
          id: string
          list_id: string
          revoked_at: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          household_id?: string
          id?: string
          list_id: string
          revoked_at?: string | null
          token?: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          household_id?: string
          id?: string
          list_id?: string
          revoked_at?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "list_share_tokens_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_share_tokens_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
        ]
      }
      lists: {
        Row: {
          color: Database["public"]["Enums"]["member_color"]
          created_at: string
          household_id: string
          icon: string | null
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: Database["public"]["Enums"]["member_color"]
          created_at?: string
          household_id?: string
          icon?: string | null
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: Database["public"]["Enums"]["member_color"]
          created_at?: string
          household_id?: string
          icon?: string | null
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lists_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_calendars: {
        Row: {
          created_at: string
          household_id: string
          id: string
          list_id: string
          member_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id?: string
          id?: string
          list_id: string
          member_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          household_id?: string
          id?: string
          list_id?: string
          member_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_calendars_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_calendars_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_calendars_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plan: {
        Row: {
          calendar_id: string
          created_at: string
          date: string
          household_id: string
          id: string
          recipe_id: string | null
          slot: Database["public"]["Enums"]["meal_slot"]
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calendar_id: string
          created_at?: string
          date: string
          household_id?: string
          id?: string
          recipe_id?: string | null
          slot: Database["public"]["Enums"]["meal_slot"]
          title?: string | null
          updated_at?: string
        }
        Update: {
          calendar_id?: string
          created_at?: string
          date?: string
          household_id?: string
          id?: string
          recipe_id?: string | null
          slot?: Database["public"]["Enums"]["meal_slot"]
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plan_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "meal_calendars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_plan_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_plan_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          active: boolean
          avatar: string | null
          color: string
          created_at: string
          earns_points: boolean
          household_id: string
          id: string
          name: string
          role: Database["public"]["Enums"]["member_role"]
          role_label: string | null
          routine_filters: Database["public"]["Enums"]["task_routine"][]
          sort_order: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          avatar?: string | null
          color?: string
          created_at?: string
          earns_points?: boolean
          household_id?: string
          id?: string
          name: string
          role?: Database["public"]["Enums"]["member_role"]
          role_label?: string | null
          routine_filters?: Database["public"]["Enums"]["task_routine"][]
          sort_order?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          avatar?: string | null
          color?: string
          created_at?: string
          earns_points?: boolean
          household_id?: string
          id?: string
          name?: string
          role?: Database["public"]["Enums"]["member_role"]
          role_label?: string | null
          routine_filters?: Database["public"]["Enums"]["task_routine"][]
          sort_order?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      points_ledger: {
        Row: {
          completion_id: string | null
          created_at: string
          delta: number
          household_id: string
          id: string
          member_id: string
          reason: string
          redemption_id: string | null
        }
        ComputedFields: never
        Insert: {
          completion_id?: string | null
          created_at?: string
          delta: number
          household_id?: string
          id?: string
          member_id: string
          reason: string
          redemption_id?: string | null
        }
        Update: {
          completion_id?: string | null
          created_at?: string
          delta?: number
          household_id?: string
          id?: string
          member_id?: string
          reason?: string
          redemption_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "points_ledger_completion_id_fkey"
            columns: ["completion_id"]
            isOneToOne: false
            referencedRelation: "task_completions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_redemption_id_fkey"
            columns: ["redemption_id"]
            isOneToOne: false
            referencedRelation: "reward_redemptions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          household_id: string
          id: string
          kind: Database["public"]["Enums"]["profile_kind"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id: string
          id: string
          kind?: Database["public"]["Enums"]["profile_kind"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          household_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["profile_kind"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          color: Database["public"]["Enums"]["member_color"]
          cook_min: number
          created_at: string
          favorite: boolean
          household_id: string
          icon: string
          id: string
          image_path: string | null
          ingredients: NonNullable<Json>
          prep_min: number
          servings: number
          source_url: string | null
          steps: NonNullable<Json>
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: Database["public"]["Enums"]["member_color"]
          cook_min?: number
          created_at?: string
          favorite?: boolean
          household_id?: string
          icon?: string
          id?: string
          image_path?: string | null
          ingredients?: NonNullable<Json>
          prep_min?: number
          servings?: number
          source_url?: string | null
          steps?: NonNullable<Json>
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          color?: Database["public"]["Enums"]["member_color"]
          cook_min?: number
          created_at?: string
          favorite?: boolean
          household_id?: string
          icon?: string
          id?: string
          image_path?: string | null
          ingredients?: NonNullable<Json>
          prep_min?: number
          servings?: number
          source_url?: string | null
          steps?: NonNullable<Json>
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipes_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_deals: {
        Row: {
          cost: number
          created_at: string
          ends_on: string
          household_id: string
          id: string
          reward_id: string
          starts_on: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost: number
          created_at?: string
          ends_on: string
          household_id?: string
          id?: string
          reward_id: string
          starts_on?: string
          updated_at?: string
        }
        Update: {
          cost?: number
          created_at?: string
          ends_on?: string
          household_id?: string
          id?: string
          reward_id?: string
          starts_on?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_deals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_deals_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_redemptions: {
        Row: {
          cost: number
          created_at: string
          decided_by: string | null
          household_id: string
          id: string
          member_id: string
          requested_at: string
          reward_id: string
          status: Database["public"]["Enums"]["redemption_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost: number
          created_at?: string
          decided_by?: string | null
          household_id?: string
          id?: string
          member_id: string
          requested_at?: string
          reward_id: string
          status?: Database["public"]["Enums"]["redemption_status"]
          updated_at?: string
        }
        Update: {
          cost?: number
          created_at?: string
          decided_by?: string | null
          household_id?: string
          id?: string
          member_id?: string
          requested_at?: string
          reward_id?: string
          status?: Database["public"]["Enums"]["redemption_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_redemptions_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          active: boolean
          aisle: string
          blurb: string
          color: Database["public"]["Enums"]["member_color"]
          cost: number
          created_at: string
          household_id: string
          icon: string | null
          id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          aisle: string
          blurb: string
          color?: Database["public"]["Enums"]["member_color"]
          cost: number
          created_at?: string
          household_id?: string
          icon?: string | null
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          aisle?: string
          blurb?: string
          color?: Database["public"]["Enums"]["member_color"]
          cost?: number
          created_at?: string
          household_id?: string
          icon?: string | null
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rewards_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      speakers: {
        Row: {
          available: boolean
          cast_host: string | null
          created_at: string
          external_id: string | null
          household_id: string
          id: string
          is_group: boolean
          kind: string
          last_seen_at: string | null
          name: string
          provider: Database["public"]["Enums"]["speaker_provider"]
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          cast_host?: string | null
          created_at?: string
          external_id?: string | null
          household_id?: string
          id?: string
          is_group?: boolean
          kind?: string
          last_seen_at?: string | null
          name: string
          provider?: Database["public"]["Enums"]["speaker_provider"]
          sort_order?: number
          updated_at?: string
        }
        Update: {
          available?: boolean
          cast_host?: string | null
          created_at?: string
          external_id?: string | null
          household_id?: string
          id?: string
          is_group?: boolean
          kind?: string
          last_seen_at?: string | null
          name?: string
          provider?: Database["public"]["Enums"]["speaker_provider"]
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "speakers_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      task_completions: {
        Row: {
          approved_by: string | null
          completed_at: string
          completed_by: string | null
          created_at: string
          for_date: string
          household_id: string
          id: string
          member_id: string | null
          period: string
          task_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          completed_at?: string
          completed_by?: string | null
          created_at?: string
          for_date: string
          household_id?: string
          id?: string
          member_id?: string | null
          period: string
          task_id: string
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          completed_at?: string
          completed_by?: string | null
          created_at?: string
          for_date?: string
          household_id?: string
          id?: string
          member_id?: string | null
          period?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_completions_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_completions_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_completions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_completions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_completions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_templates: {
        Row: {
          created_at: string
          created_by: string | null
          frequency: Database["public"]["Enums"]["task_frequency"]
          household_id: string
          icon: string
          id: string
          points: number
          title: string
          updated_at: string
          uses: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          frequency: Database["public"]["Enums"]["task_frequency"]
          household_id?: string
          icon: string
          id?: string
          points?: number
          title: string
          updated_at?: string
          uses?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          frequency?: Database["public"]["Enums"]["task_frequency"]
          household_id?: string
          icon?: string
          id?: string
          points?: number
          title?: string
          updated_at?: string
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "task_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_templates_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          archived_at: string | null
          bounty_id: string | null
          created_at: string
          days: number[] | null
          due_date: string | null
          due_day: number | null
          every_weeks: number | null
          frequency: Database["public"]["Enums"]["task_frequency"] | null
          household_id: string
          icon: string | null
          id: string
          member_id: string | null
          once_on: string | null
          points: number
          recurrence: string | null
          routine: Database["public"]["Enums"]["task_routine"] | null
          sort_order: number
          template_id: string | null
          title: string | null
          updated_at: string
          week_of: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          bounty_id?: string | null
          created_at?: string
          days?: number[] | null
          due_date?: string | null
          due_day?: number | null
          every_weeks?: number | null
          frequency?: Database["public"]["Enums"]["task_frequency"] | null
          household_id?: string
          icon?: string | null
          id?: string
          member_id?: string | null
          once_on?: string | null
          points?: number
          recurrence?: string | null
          routine?: Database["public"]["Enums"]["task_routine"] | null
          sort_order?: number
          template_id?: string | null
          title?: string | null
          updated_at?: string
          week_of?: string | null
        }
        Update: {
          archived_at?: string | null
          bounty_id?: string | null
          created_at?: string
          days?: number[] | null
          due_date?: string | null
          due_day?: number | null
          every_weeks?: number | null
          frequency?: Database["public"]["Enums"]["task_frequency"] | null
          household_id?: string
          icon?: string | null
          id?: string
          member_id?: string | null
          once_on?: string | null
          points?: number
          recurrence?: string | null
          routine?: Database["public"]["Enums"]["task_routine"] | null
          sort_order?: number
          template_id?: string | null
          title?: string | null
          updated_at?: string
          week_of?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_bounty_id_fkey"
            columns: ["bounty_id"]
            isOneToOne: false
            referencedRelation: "bounties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "task_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_drinks: {
        Row: {
          created_at: string
          drink: NonNullable<Json>
          household_id: string
          id: string
          kind: string
          model: string
          recipe_id: string | null
          updated_at: string
          verdict: string | null
          week_of: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drink: NonNullable<Json>
          household_id: string
          id?: string
          kind: string
          model: string
          recipe_id?: string | null
          updated_at?: string
          verdict?: string | null
          week_of: string
        }
        Update: {
          created_at?: string
          drink?: NonNullable<Json>
          household_id?: string
          id?: string
          kind?: string
          model?: string
          recipe_id?: string | null
          updated_at?: string
          verdict?: string | null
          week_of?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_drinks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_drinks_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlist: {
        Row: {
          created_at: string
          household_id: string
          member_id: string
          reward_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          household_id?: string
          member_id: string
          reward_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          household_id?: string
          member_id?: string
          reward_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wishlist_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wishlist_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      member_points: {
        Row: {
          balance: number | null
          household_id: string | null
          member_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "points_ledger_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      strava_links: {
        Row: {
          athlete_id: string | null
          athlete_name: string | null
          household_id: string | null
          id: string | null
          linked_at: string | null
          member_id: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_id?: string | null
          athlete_name?: never
          household_id?: string | null
          id?: string | null
          linked_at?: string | null
          member_id?: never
        }
        Update: {
          athlete_id?: string | null
          athlete_name?: never
          household_id?: string | null
          id?: string | null
          linked_at?: string | null
          member_id?: never
        }
        Relationships: [
          {
            foreignKeyName: "integrations_v2_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _hunt_advance: {
        Args: { p_kind: string; p_player_id: string; p_session_id: string }
        Returns: undefined
      }
      _hunt_bump_hint: {
        Args: { p_peek: boolean; p_session_id: string }
        Returns: undefined
      }
      _hunt_kiosk_session: {
        Args: { p_session_id: string }
        Returns: {
          created_at: string
          hint_level: number
          hints_used: number
          household_id: string
          hunt_id: string
          id: string
          join_token: string
          paused_at: string | null
          paused_total: string
          phase: string | null
          started_at: string | null
          status: string
          step: number
          stopped_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "hunt_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _hunt_log: {
        Args: {
          p_kind: string
          p_player_id?: string
          p_session_id: string
          p_step: number
          p_text: string
        }
        Returns: undefined
      }
      _hunt_log_text: {
        Args: { p_hunt_id: string; p_key: string; p_step: number }
        Returns: string
      }
      _hunt_phone_payload: {
        Args: { p_player_id: string; p_session_id: string }
        Returns: Json
      }
      _hunt_rank: { Args: { p_entry_id: string }; Returns: Json }
      _hunt_set_phase: {
        Args: { p_phase: string; p_player_id: string; p_session_id: string }
        Returns: undefined
      }
      claim_member: {
        Args: { p_member: string; p_pin?: string }
        Returns: undefined
      }
      cleanup_jukebox_commands: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      complete_plan_part: {
        Args: { p_feel?: string; p_member: string; p_part: string }
        Returns: {
          created_at: string
          date: string
          distance_mi: number | null
          external_id: string | null
          feel: string | null
          id: string
          kind: string
          member_id: string
          minutes: number
          plan_part: string | null
          source: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "activities"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      current_household_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      current_profile_kind: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["profile_kind"]
      }
      dislike_weekly_drink: { Args: { p_id: string }; Returns: undefined }
      ensure_weekly_reward_deals: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      hunt_begin: {
        Args: { p_session_id: string }
        Returns: {
          created_at: string
          hint_level: number
          hints_used: number
          household_id: string
          hunt_id: string
          id: string
          join_token: string
          paused_at: string | null
          paused_total: string
          phase: string | null
          started_at: string | null
          status: string
          step: number
          stopped_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "hunt_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      hunt_checkin: {
        Args: { p_device_token: string; p_letters?: string; p_tag_id?: string }
        Returns: Json
      }
      hunt_create_lobby: {
        Args: { p_hunt_id: string }
        Returns: {
          created_at: string
          hint_level: number
          hints_used: number
          household_id: string
          hunt_id: string
          id: string
          join_token: string
          paused_at: string | null
          paused_total: string
          phase: string | null
          started_at: string | null
          status: string
          step: number
          stopped_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "hunt_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      hunt_elapsed_seconds: {
        Args: {
          s: Omit<
            Database["public"]["Tables"]["hunt_sessions"]["Row"],
            Database["public"]["Tables"]["hunt_sessions"]["ComputedFields"]
          >
        }
        Returns: number
      }
      hunt_end: {
        Args: { p_session_id: string }
        Returns: {
          created_at: string
          hint_level: number
          hints_used: number
          household_id: string
          hunt_id: string
          id: string
          join_token: string
          paused_at: string | null
          paused_total: string
          phase: string | null
          started_at: string | null
          status: string
          step: number
          stopped_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "hunt_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      hunt_initial_phase: { Args: { p_type: string }; Returns: string }
      hunt_join: {
        Args: {
          p_color: string
          p_device_token?: string
          p_join_token: string
          p_name: string
        }
        Returns: Json
      }
      hunt_next_hint: {
        Args: { p_phase?: string; p_session_id: string; p_step: number }
        Returns: {
          created_at: string
          hint_level: number
          hints_used: number
          household_id: string
          hunt_id: string
          id: string
          join_token: string
          paused_at: string | null
          paused_total: string
          phase: string | null
          started_at: string | null
          status: string
          step: number
          stopped_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "hunt_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      hunt_pause: {
        Args: { p_session_id: string }
        Returns: {
          created_at: string
          hint_level: number
          hints_used: number
          household_id: string
          hunt_id: string
          id: string
          join_token: string
          paused_at: string | null
          paused_total: string
          phase: string | null
          started_at: string | null
          status: string
          step: number
          stopped_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "hunt_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      hunt_phone_hint: {
        Args: {
          p_device_token: string
          p_peek?: boolean
          p_phase?: string
          p_step: number
        }
        Returns: Json
      }
      hunt_phone_state: {
        Args: { p_device_token?: string; p_join_token?: string }
        Returns: Json
      }
      hunt_puzzle_solved: {
        Args: { p_device_token: string; p_phase?: string; p_step: number }
        Returns: Json
      }
      hunt_resume: {
        Args: { p_session_id: string }
        Returns: {
          created_at: string
          hint_level: number
          hints_used: number
          household_id: string
          hunt_id: string
          id: string
          join_token: string
          paused_at: string | null
          paused_total: string
          phase: string | null
          started_at: string | null
          status: string
          step: number
          stopped_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "hunt_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      hunt_save_result: {
        Args: { p_coasters?: number; p_session_id: string; p_team_name: string }
        Returns: Json
      }
      hunt_submit_code: {
        Args: { p_code: string; p_entered_at?: string; p_session_id: string }
        Returns: Json
      }
      import_strava_activity: {
        Args: {
          p_date?: string
          p_distance_mi?: number
          p_external_id: string
          p_kind: string
          p_member: string
          p_minutes: number
          p_title: string
        }
        Returns: {
          created_at: string
          date: string
          distance_mi: number | null
          external_id: string | null
          feel: string | null
          id: string
          kind: string
          member_id: string
          minutes: number
          plan_part: string | null
          source: string
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "activities"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      invoke_calendar_sync: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      invoke_coach_daily: { Args: Record<PropertyKey, never>; Returns: number }
      invoke_weekly_drinks: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      join_household: { Args: { p_code: string }; Returns: string }
      save_weekly_drink: { Args: { p_id: string }; Returns: string }
      server_now: { Args: Record<PropertyKey, never>; Returns: string }
      set_parent_pin: { Args: { pin: string }; Returns: undefined }
      upsert_coach_plan_part: {
        Args: {
          p_date: string
          p_fragment: Json
          p_member: string
          p_model?: string
          p_part: string
        }
        Returns: {
          created_at: string
          date: string
          direction: string | null
          member_id: string
          model: string
          plan: NonNullable<Json>
          signals: Json | null
          swap_reason: string | null
        }
        SetofOptions: {
          from: "*"
          to: "coach_plans"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      verify_parent_pin: { Args: { pin: string }; Returns: boolean }
    }
    Enums: {
      jukebox_command_status: "pending" | "done" | "failed"
      jukebox_command_type:
        | "play"
        | "pause"
        | "resume"
        | "skip"
        | "previous"
        | "volume"
        | "transfer"
        | "queue_add"
        | "refresh_speakers"
        | "advance"
        | "shuffle"
        | "repeat"
      jukebox_media_kind: "track" | "album" | "playlist"
      meal_slot: "breakfast" | "lunch" | "dinner" | "snack"
      member_color:
        | "moss"
        | "clay"
        | "honey"
        | "fjord"
        | "plum"
        | "pine"
        | "berry"
        | "sand"
        | "ocean"
        | "rose"
        | "slate"
      member_role: "parent" | "child"
      profile_kind: "person" | "kiosk"
      redemption_status: "requested" | "approved" | "denied"
      speaker_provider: "spotify_connect" | "cast" | "alexa"
      task_frequency: "daily" | "weekly"
      task_routine: "morning" | "afternoon" | "evening" | "chores"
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
      jukebox_command_status: ["pending", "done", "failed"],
      jukebox_command_type: [
        "play",
        "pause",
        "resume",
        "skip",
        "previous",
        "volume",
        "transfer",
        "queue_add",
        "refresh_speakers",
        "advance",
        "shuffle",
        "repeat",
      ],
      jukebox_media_kind: ["track", "album", "playlist"],
      meal_slot: ["breakfast", "lunch", "dinner", "snack"],
      member_color: [
        "moss",
        "clay",
        "honey",
        "fjord",
        "plum",
        "pine",
        "berry",
        "sand",
        "ocean",
        "rose",
        "slate",
      ],
      member_role: ["parent", "child"],
      profile_kind: ["person", "kiosk"],
      redemption_status: ["requested", "approved", "denied"],
      speaker_provider: ["spotify_connect", "cast", "alexa"],
      task_frequency: ["daily", "weekly"],
      task_routine: ["morning", "afternoon", "evening", "chores"],
    },
  },
} as const
