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
      clauses: {
        Row: {
          activity: Json
          contract_types: Json
          created_at: string
          deviation_rate: number
          fallbacks: Json
          family: string
          guidance: string
          id: string
          jurisdiction: string
          name: string
          never_accept: string
          owner: string
          review_note: string
          risk: string
          standard: string
          status: string
          updated_at: string
          usage: number
          versions: Json
        }
        Insert: {
          activity?: Json
          contract_types?: Json
          created_at?: string
          deviation_rate?: number
          fallbacks?: Json
          family?: string
          guidance?: string
          id: string
          jurisdiction?: string
          name: string
          never_accept?: string
          owner?: string
          review_note?: string
          risk?: string
          standard?: string
          status?: string
          updated_at?: string
          usage?: number
          versions?: Json
        }
        Update: {
          activity?: Json
          contract_types?: Json
          created_at?: string
          deviation_rate?: number
          fallbacks?: Json
          family?: string
          guidance?: string
          id?: string
          jurisdiction?: string
          name?: string
          never_accept?: string
          owner?: string
          review_note?: string
          risk?: string
          standard?: string
          status?: string
          updated_at?: string
          usage?: number
          versions?: Json
        }
        Relationships: []
      }
      mdm_approval_steps: {
        Row: {
          change_id: string
          decided_at: string | null
          decided_by: string
          id: string
          reason: string
          role: string
          seq: number
          status: string
        }
        Insert: {
          change_id: string
          decided_at?: string | null
          decided_by?: string
          id?: string
          reason?: string
          role: string
          seq: number
          status?: string
        }
        Update: {
          change_id?: string
          decided_at?: string | null
          decided_by?: string
          id?: string
          reason?: string
          role?: string
          seq?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "mdm_approval_steps_change_id_fkey"
            columns: ["change_id"]
            isOneToOne: false
            referencedRelation: "mdm_change_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      mdm_change_requests: {
        Row: {
          action: string
          created_at: string
          decided_at: string | null
          entity: string
          entity_id: string
          history: Json
          id: string
          justification: string
          payload: Json
          reason: string
          requested_by: string
          stage: string
          status: string
          target_systems: Json
        }
        Insert: {
          action?: string
          created_at?: string
          decided_at?: string | null
          entity: string
          entity_id: string
          history?: Json
          id?: string
          justification?: string
          payload?: Json
          reason?: string
          requested_by?: string
          stage?: string
          status?: string
          target_systems?: Json
        }
        Update: {
          action?: string
          created_at?: string
          decided_at?: string | null
          entity?: string
          entity_id?: string
          history?: Json
          id?: string
          justification?: string
          payload?: Json
          reason?: string
          requested_by?: string
          stage?: string
          status?: string
          target_systems?: Json
        }
        Relationships: []
      }
      mdm_field_mappings: {
        Row: {
          entity: string
          id: string
          mdm_field: string
          system_field: string
          system_id: string
        }
        Insert: {
          entity: string
          id?: string
          mdm_field: string
          system_field?: string
          system_id: string
        }
        Update: {
          entity?: string
          id?: string
          mdm_field?: string
          system_field?: string
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mdm_field_mappings_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "mdm_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      mdm_materials: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          kind: string
          lifecycle_status: string
          status: string
          unit: string
          updated_at: string
          zone: string
        }
        Insert: {
          category?: string
          created_at?: string
          description: string
          id: string
          kind?: string
          lifecycle_status?: string
          status?: string
          unit?: string
          updated_at?: string
          zone?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          kind?: string
          lifecycle_status?: string
          status?: string
          unit?: string
          updated_at?: string
          zone?: string
        }
        Relationships: []
      }
      mdm_onboarding: {
        Row: {
          answers: Json
          business_need: string
          category: string
          change_id: string | null
          comments: Json
          company: string
          contact_email: string
          contact_name: string
          country: string
          created_at: string
          documents: Json
          history: Json
          id: string
          invite_expires: string
          invite_token: string
          requested_by: string
          status: string
          supplier_id: string
          target_systems: Json
          updated_at: string
          zone: string
          zone_step: boolean
        }
        Insert: {
          answers?: Json
          business_need?: string
          category?: string
          change_id?: string | null
          comments?: Json
          company: string
          contact_email?: string
          contact_name?: string
          country?: string
          created_at?: string
          documents?: Json
          history?: Json
          id: string
          invite_expires?: string
          invite_token?: string
          requested_by?: string
          status?: string
          supplier_id: string
          target_systems?: Json
          updated_at?: string
          zone?: string
          zone_step?: boolean
        }
        Update: {
          answers?: Json
          business_need?: string
          category?: string
          change_id?: string | null
          comments?: Json
          company?: string
          contact_email?: string
          contact_name?: string
          country?: string
          created_at?: string
          documents?: Json
          history?: Json
          id?: string
          invite_expires?: string
          invite_token?: string
          requested_by?: string
          status?: string
          supplier_id?: string
          target_systems?: Json
          updated_at?: string
          zone?: string
          zone_step?: boolean
        }
        Relationships: []
      }
      mdm_org_units: {
        Row: {
          code: string
          country: string
          created_at: string
          id: string
          kind: string
          name: string
          parent_id: string | null
          status: string
        }
        Insert: {
          code?: string
          country?: string
          created_at?: string
          id: string
          kind?: string
          name: string
          parent_id?: string | null
          status?: string
        }
        Update: {
          code?: string
          country?: string
          created_at?: string
          id?: string
          kind?: string
          name?: string
          parent_id?: string | null
          status?: string
        }
        Relationships: []
      }
      mdm_settings: {
        Row: {
          approval_required: boolean
          entity: string
          required_fields: Json
          zone_approval: boolean
        }
        Insert: {
          approval_required?: boolean
          entity: string
          required_fields?: Json
          zone_approval?: boolean
        }
        Update: {
          approval_required?: boolean
          entity?: string
          required_fields?: Json
          zone_approval?: boolean
        }
        Relationships: []
      }
      mdm_sync_events: {
        Row: {
          created_at: string
          direction: string
          entity: string
          entity_id: string
          id: string
          message: string
          payload: Json
          status: string
          system_id: string
        }
        Insert: {
          created_at?: string
          direction?: string
          entity: string
          entity_id: string
          id?: string
          message?: string
          payload?: Json
          status: string
          system_id: string
        }
        Update: {
          created_at?: string
          direction?: string
          entity?: string
          entity_id?: string
          id?: string
          message?: string
          payload?: Json
          status?: string
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mdm_sync_events_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "mdm_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      mdm_system_links: {
        Row: {
          created_at: string
          entity: string
          entity_id: string
          error: string
          external_id: string
          id: string
          last_sent_at: string | null
          status: string
          system_id: string
        }
        Insert: {
          created_at?: string
          entity: string
          entity_id: string
          error?: string
          external_id?: string
          id?: string
          last_sent_at?: string | null
          status?: string
          system_id: string
        }
        Update: {
          created_at?: string
          entity?: string
          entity_id?: string
          error?: string
          external_id?: string
          id?: string
          last_sent_at?: string | null
          status?: string
          system_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mdm_system_links_system_id_fkey"
            columns: ["system_id"]
            isOneToOne: false
            referencedRelation: "mdm_systems"
            referencedColumns: ["id"]
          },
        ]
      }
      mdm_systems: {
        Row: {
          created_at: string
          entities: Json
          id: string
          kind: string
          last_sync: string | null
          name: string
          status: string
          zone: string
        }
        Insert: {
          created_at?: string
          entities?: Json
          id: string
          kind: string
          last_sync?: string | null
          name: string
          status?: string
          zone?: string
        }
        Update: {
          created_at?: string
          entities?: Json
          id?: string
          kind?: string
          last_sync?: string | null
          name?: string
          status?: string
          zone?: string
        }
        Relationships: []
      }
      ops_payment_run_items: {
        Row: {
          invoice_id: string
          run_id: string
        }
        Insert: {
          invoice_id: string
          run_id: string
        }
        Update: {
          invoice_id?: string
          run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_payment_run_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "vendor_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ops_payment_run_items_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "ops_payment_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_payment_runs: {
        Row: {
          created_at: string
          created_by: string
          id: string
          released_at: string | null
          run_date: string
          status: string
          total_usd: number
        }
        Insert: {
          created_at?: string
          created_by?: string
          id: string
          released_at?: string | null
          run_date?: string
          status?: string
          total_usd?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          released_at?: string | null
          run_date?: string
          status?: string
          total_usd?: number
        }
        Relationships: []
      }
      requestor_admins: {
        Row: {
          display_name: string
          email: string
        }
        Insert: {
          display_name?: string
          email: string
        }
        Update: {
          display_name?: string
          email?: string
        }
        Relationships: []
      }
      requestor_ai_blocks: {
        Row: {
          created_at: string
          reason: string
          status: number
          user_id: string
        }
        Insert: {
          created_at?: string
          reason: string
          status: number
          user_id: string
        }
        Update: {
          created_at?: string
          reason?: string
          status?: number
          user_id?: string
        }
        Relationships: []
      }
      requestor_approval_steps: {
        Row: {
          approver_email: string
          approver_name: string
          decided_at: string | null
          id: string
          purchase_id: string
          reason: string
          role: string
          seq: number
          status: string
        }
        Insert: {
          approver_email: string
          approver_name: string
          decided_at?: string | null
          id?: string
          purchase_id: string
          reason?: string
          role: string
          seq: number
          status?: string
        }
        Update: {
          approver_email?: string
          approver_name?: string
          decided_at?: string | null
          id?: string
          purchase_id?: string
          reason?: string
          role?: string
          seq?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "requestor_approval_steps_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "requestor_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      requestor_approvers: {
        Row: {
          active: boolean
          created_at: string
          display_name: string
          email: string
          id: string
          role: string
          zone: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          display_name: string
          email: string
          id?: string
          role: string
          zone?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          role?: string
          zone?: string
        }
        Relationships: []
      }
      requestor_fx_rates: {
        Row: {
          created_at: string
          currency: string
          rate_to_usd: number
          valid_from: string
        }
        Insert: {
          created_at?: string
          currency: string
          rate_to_usd: number
          valid_from?: string
        }
        Update: {
          created_at?: string
          currency?: string
          rate_to_usd?: number
          valid_from?: string
        }
        Relationships: []
      }
      requestor_purchases: {
        Row: {
          category: string
          country: string
          created_at: string
          currency: string
          delivery_date: string
          history: Json
          id: string
          justification: string
          material_id: string | null
          off_catalog: boolean
          operation: string
          org_unit_id: string | null
          po_number: string | null
          po_status: string
          pr_number: string
          quantity: number
          received_quantity: number
          requester_email: string
          rule_id: string | null
          rule_name: string
          stage: string
          status: string
          supplier: string
          supplier_id: string | null
          thread_id: string | null
          title: string
          unit: string
          unit_price: number
          user_id: string
          value_usd: number
          vendor_status: string
          zone: string
        }
        Insert: {
          category?: string
          country?: string
          created_at?: string
          currency?: string
          delivery_date: string
          history?: Json
          id?: string
          justification: string
          material_id?: string | null
          off_catalog?: boolean
          operation?: string
          org_unit_id?: string | null
          po_number?: string | null
          po_status?: string
          pr_number?: string
          quantity: number
          received_quantity?: number
          requester_email?: string
          rule_id?: string | null
          rule_name?: string
          stage?: string
          status?: string
          supplier: string
          supplier_id?: string | null
          thread_id?: string | null
          title: string
          unit: string
          unit_price: number
          user_id?: string
          value_usd?: number
          vendor_status?: string
          zone?: string
        }
        Update: {
          category?: string
          country?: string
          created_at?: string
          currency?: string
          delivery_date?: string
          history?: Json
          id?: string
          justification?: string
          material_id?: string | null
          off_catalog?: boolean
          operation?: string
          org_unit_id?: string | null
          po_number?: string | null
          po_status?: string
          pr_number?: string
          quantity?: number
          received_quantity?: number
          requester_email?: string
          rule_id?: string | null
          rule_name?: string
          stage?: string
          status?: string
          supplier?: string
          supplier_id?: string | null
          thread_id?: string | null
          title?: string
          unit?: string
          unit_price?: number
          user_id?: string
          value_usd?: number
          vendor_status?: string
          zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "requestor_purchases_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "requestor_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      requestor_receipts: {
        Row: {
          gr_number: string
          id: string
          note: string
          purchase_id: string
          quantity: number
          received_at: string
          reversal_note: string
          reversed_at: string | null
          user_id: string
        }
        Insert: {
          gr_number?: string
          id?: string
          note?: string
          purchase_id: string
          quantity: number
          received_at?: string
          reversal_note?: string
          reversed_at?: string | null
          user_id: string
        }
        Update: {
          gr_number?: string
          id?: string
          note?: string
          purchase_id?: string
          quantity?: number
          received_at?: string
          reversal_note?: string
          reversed_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "requestor_receipts_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "requestor_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      requestor_rules: {
        Row: {
          active: boolean
          category: string
          country: string
          created_at: string
          id: string
          max_usd: number | null
          min_usd: number
          name: string
          off_catalog: boolean | null
          priority: number
          steps: Json
          zone: string
        }
        Insert: {
          active?: boolean
          category?: string
          country?: string
          created_at?: string
          id?: string
          max_usd?: number | null
          min_usd?: number
          name: string
          off_catalog?: boolean | null
          priority?: number
          steps?: Json
          zone?: string
        }
        Update: {
          active?: boolean
          category?: string
          country?: string
          created_at?: string
          id?: string
          max_usd?: number | null
          min_usd?: number
          name?: string
          off_catalog?: boolean | null
          priority?: number
          steps?: Json
          zone?: string
        }
        Relationships: []
      }
      requestor_threads: {
        Row: {
          created_at: string
          id: string
          messages: Json
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          messages?: Json
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: Json
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      requestor_zones: {
        Row: {
          active: boolean
          code: string
          name: string
        }
        Insert: {
          active?: boolean
          code: string
          name: string
        }
        Update: {
          active?: boolean
          code?: string
          name?: string
        }
        Relationships: []
      }
      sourcing_bids: {
        Row: {
          event_id: string
          lead_days: number
          note: string
          prices: Json
          revisions: number
          status: string
          supplier_id: string
          total: number
          updated_at: string
        }
        Insert: {
          event_id: string
          lead_days?: number
          note?: string
          prices?: Json
          revisions?: number
          status?: string
          supplier_id: string
          total?: number
          updated_at?: string
        }
        Update: {
          event_id?: string
          lead_days?: number
          note?: string
          prices?: Json
          revisions?: number
          status?: string
          supplier_id?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sourcing_bids_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "sourcing_events"
            referencedColumns: ["id"]
          },
        ]
      }
      sourcing_events: {
        Row: {
          award_note: string
          awarded_supplier_id: string | null
          category: string
          created_at: string
          created_by: string
          deadline: string
          description: string
          id: string
          status: string
          title: string
          weights: Json
          zone: string
        }
        Insert: {
          award_note?: string
          awarded_supplier_id?: string | null
          category?: string
          created_at?: string
          created_by?: string
          deadline: string
          description?: string
          id: string
          status?: string
          title: string
          weights?: Json
          zone?: string
        }
        Update: {
          award_note?: string
          awarded_supplier_id?: string | null
          category?: string
          created_at?: string
          created_by?: string
          deadline?: string
          description?: string
          id?: string
          status?: string
          title?: string
          weights?: Json
          zone?: string
        }
        Relationships: []
      }
      sourcing_invites: {
        Row: {
          event_id: string
          quality_score: number
          status: string
          supplier_id: string
        }
        Insert: {
          event_id: string
          quality_score?: number
          status?: string
          supplier_id: string
        }
        Update: {
          event_id?: string
          quality_score?: number
          status?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sourcing_invites_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "sourcing_events"
            referencedColumns: ["id"]
          },
        ]
      }
      sourcing_lines: {
        Row: {
          description: string
          event_id: string
          id: string
          quantity: number
          seq: number
          unit: string
        }
        Insert: {
          description: string
          event_id: string
          id?: string
          quantity: number
          seq?: number
          unit?: string
        }
        Update: {
          description?: string
          event_id?: string
          id?: string
          quantity?: number
          seq?: number
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "sourcing_lines_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "sourcing_events"
            referencedColumns: ["id"]
          },
        ]
      }
      sourcing_questions: {
        Row: {
          answer: string
          created_at: string
          event_id: string
          id: string
          question: string
          supplier_id: string
        }
        Insert: {
          answer?: string
          created_at?: string
          event_id: string
          id?: string
          question: string
          supplier_id: string
        }
        Update: {
          answer?: string
          created_at?: string
          event_id?: string
          id?: string
          question?: string
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sourcing_questions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "sourcing_events"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          category: string
          contact: string
          contact_role: string
          country: string
          created_at: string
          cyber_exposure: number
          email: string
          esg_rating: number
          financial_health: number
          headquarters: string
          id: string
          lifecycle_status: string
          name: string
          owner: string
          payment_terms: string
          relationship_since: string
          status: string
          tax_id: string
          updated_at: string
        }
        Insert: {
          category?: string
          contact?: string
          contact_role?: string
          country?: string
          created_at?: string
          cyber_exposure?: number
          email?: string
          esg_rating?: number
          financial_health?: number
          headquarters?: string
          id: string
          lifecycle_status?: string
          name: string
          owner?: string
          payment_terms?: string
          relationship_since?: string
          status?: string
          tax_id?: string
          updated_at?: string
        }
        Update: {
          category?: string
          contact?: string
          contact_role?: string
          country?: string
          created_at?: string
          cyber_exposure?: number
          email?: string
          esg_rating?: number
          financial_health?: number
          headquarters?: string
          id?: string
          lifecycle_status?: string
          name?: string
          owner?: string
          payment_terms?: string
          relationship_since?: string
          status?: string
          tax_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tech_admins: {
        Row: {
          granted_at: string
          person_id: string
        }
        Insert: {
          granted_at?: string
          person_id: string
        }
        Update: {
          granted_at?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_admins_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_agenda_events: {
        Row: {
          created_at: string
          ends_on: string
          id: string
          kind: string
          location: string
          note: string
          person_id: string | null
          recurring_yearly: boolean
          starts_on: string
          title: string
        }
        Insert: {
          created_at?: string
          ends_on: string
          id?: string
          kind?: string
          location?: string
          note?: string
          person_id?: string | null
          recurring_yearly?: boolean
          starts_on: string
          title: string
        }
        Update: {
          created_at?: string
          ends_on?: string
          id?: string
          kind?: string
          location?: string
          note?: string
          person_id?: string | null
          recurring_yearly?: boolean
          starts_on?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_agenda_events_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_allocations: {
        Row: {
          id: string
          percent: number
          person_id: string
          role: string
          squad_id: string
        }
        Insert: {
          id?: string
          percent?: number
          person_id: string
          role?: string
          squad_id: string
        }
        Update: {
          id?: string
          percent?: number
          person_id?: string
          role?: string
          squad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_allocations_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_allocations_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "tech_squads"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_announcements: {
        Row: {
          author: string
          body: string
          created_at: string
          id: string
          pinned: boolean
          squad_id: string | null
          title: string
        }
        Insert: {
          author?: string
          body?: string
          created_at?: string
          id?: string
          pinned?: boolean
          squad_id?: string | null
          title: string
        }
        Update: {
          author?: string
          body?: string
          created_at?: string
          id?: string
          pinned?: boolean
          squad_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_announcements_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "tech_squads"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_capabilities: {
        Row: {
          created_at: string
          description: string
          function: string
          id: string
          layer: string
          name: string
          pillar: string
          status: string
        }
        Insert: {
          created_at?: string
          description?: string
          function: string
          id?: string
          layer?: string
          name: string
          pillar: string
          status?: string
        }
        Update: {
          created_at?: string
          description?: string
          function?: string
          id?: string
          layer?: string
          name?: string
          pillar?: string
          status?: string
        }
        Relationships: []
      }
      tech_commitments: {
        Row: {
          created_at: string
          due_date: string
          id: string
          owner_id: string | null
          progress: number
          source: string
          squad_id: string | null
          status: string
          target_id: string | null
          title: string
        }
        Insert: {
          created_at?: string
          due_date?: string
          id?: string
          owner_id?: string | null
          progress?: number
          source?: string
          squad_id?: string | null
          status?: string
          target_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          due_date?: string
          id?: string
          owner_id?: string | null
          progress?: number
          source?: string
          squad_id?: string | null
          status?: string
          target_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_commitments_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_commitments_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "tech_squads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_commitments_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "tech_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_financials: {
        Row: {
          actual: number
          category: string
          forecast: number
          id: string
          period: string
          plan: number
          squad_id: string | null
          tool_id: string | null
          type: string
          version: number
        }
        Insert: {
          actual?: number
          category?: string
          forecast?: number
          id?: string
          period: string
          plan?: number
          squad_id?: string | null
          tool_id?: string | null
          type: string
          version?: number
        }
        Update: {
          actual?: number
          category?: string
          forecast?: number
          id?: string
          period?: string
          plan?: number
          squad_id?: string | null
          tool_id?: string | null
          type?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "tech_financials_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "tech_squads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_financials_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tech_tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_initiatives: {
        Row: {
          dependency_id: string | null
          end_date: string
          id: string
          name: string
          notes: string
          owner: string
          phase: string
          progress: number
          start_date: string
          status: string
          tool_id: string | null
          version: number
          zone: string
        }
        Insert: {
          dependency_id?: string | null
          end_date: string
          id?: string
          name: string
          notes?: string
          owner?: string
          phase?: string
          progress?: number
          start_date: string
          status?: string
          tool_id?: string | null
          version?: number
          zone?: string
        }
        Update: {
          dependency_id?: string | null
          end_date?: string
          id?: string
          name?: string
          notes?: string
          owner?: string
          phase?: string
          progress?: number
          start_date?: string
          status?: string
          tool_id?: string | null
          version?: number
          zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_initiatives_dependency_id_fkey"
            columns: ["dependency_id"]
            isOneToOne: false
            referencedRelation: "tech_initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_initiatives_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tech_tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_meeting_items: {
        Row: {
          commitment_id: string | null
          due_date: string | null
          id: string
          kind: string
          meeting_id: string
          owner_id: string | null
          seq: number
          text: string
        }
        Insert: {
          commitment_id?: string | null
          due_date?: string | null
          id?: string
          kind: string
          meeting_id: string
          owner_id?: string | null
          seq?: number
          text: string
        }
        Update: {
          commitment_id?: string | null
          due_date?: string | null
          id?: string
          kind?: string
          meeting_id?: string
          owner_id?: string | null
          seq?: number
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_meeting_items_commitment_id_fkey"
            columns: ["commitment_id"]
            isOneToOne: false
            referencedRelation: "tech_commitments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_meeting_items_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "tech_meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_meeting_items_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_meetings: {
        Row: {
          id: string
          kind: string
          meeting_date: string
          notes: string
          status: string
          title: string
        }
        Insert: {
          id?: string
          kind: string
          meeting_date: string
          notes?: string
          status?: string
          title: string
        }
        Update: {
          id?: string
          kind?: string
          meeting_date?: string
          notes?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      tech_people: {
        Row: {
          cost_type: string
          created_at: string
          email: string
          id: string
          location: string
          manager_id: string | null
          name: string
          role: string
          seniority: string
        }
        Insert: {
          cost_type?: string
          created_at?: string
          email?: string
          id?: string
          location?: string
          manager_id?: string | null
          name: string
          role?: string
          seniority?: string
        }
        Update: {
          cost_type?: string
          created_at?: string
          email?: string
          id?: string
          location?: string
          manager_id?: string | null
          name?: string
          role?: string
          seniority?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_people_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_ppms: {
        Row: {
          granted_at: string
          person_id: string
        }
        Insert: {
          granted_at?: string
          person_id: string
        }
        Update: {
          granted_at?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_ppms_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_relationships: {
        Row: {
          id: string
          method: string
          name: string
          source_id: string
          status: string
          target_id: string
        }
        Insert: {
          id?: string
          method?: string
          name: string
          source_id: string
          status?: string
          target_id: string
        }
        Update: {
          id?: string
          method?: string
          name?: string
          source_id?: string
          status?: string
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_relationships_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "tech_tools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_relationships_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "tech_tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_resources: {
        Row: {
          classification: string
          created_at: string
          description: string
          format: string
          id: string
          kind: string
          location: string
          name: string
          owner: string
          review_date: string | null
          status: string
          tool_id: string | null
          version: string
        }
        Insert: {
          classification?: string
          created_at?: string
          description?: string
          format?: string
          id?: string
          kind: string
          location?: string
          name: string
          owner?: string
          review_date?: string | null
          status?: string
          tool_id?: string | null
          version?: string
        }
        Update: {
          classification?: string
          created_at?: string
          description?: string
          format?: string
          id?: string
          kind?: string
          location?: string
          name?: string
          owner?: string
          review_date?: string | null
          status?: string
          tool_id?: string | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_resources_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tech_tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_squads: {
        Row: {
          created_at: string
          id: string
          lead_id: string | null
          mission: string
          name: string
          tribe_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          lead_id?: string | null
          mission?: string
          name: string
          tribe_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lead_id?: string | null
          mission?: string
          name?: string
          tribe_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tech_squads_tribe_id_fkey"
            columns: ["tribe_id"]
            isOneToOne: false
            referencedRelation: "tech_tribes"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_targets: {
        Row: {
          actual: number
          baseline: number
          id: string
          metric: string
          name: string
          owner_id: string | null
          squad_id: string | null
          starred: boolean
          target: number
          unit: string
          version: number
          weight: number
          year: number
        }
        Insert: {
          actual?: number
          baseline?: number
          id?: string
          metric?: string
          name: string
          owner_id?: string | null
          squad_id?: string | null
          starred?: boolean
          target?: number
          unit?: string
          version?: number
          weight?: number
          year?: number
        }
        Update: {
          actual?: number
          baseline?: number
          id?: string
          metric?: string
          name?: string
          owner_id?: string | null
          squad_id?: string | null
          starred?: boolean
          target?: number
          unit?: string
          version?: number
          weight?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "tech_targets_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_targets_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "tech_squads"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_tool_coverage: {
        Row: {
          capability_id: string
          created_at: string
          go_live: string
          id: string
          initiative_id: string | null
          note: string
          org_unit_id: string
          status: string
          tool_id: string
        }
        Insert: {
          capability_id: string
          created_at?: string
          go_live: string
          id?: string
          initiative_id?: string | null
          note?: string
          org_unit_id: string
          status?: string
          tool_id: string
        }
        Update: {
          capability_id?: string
          created_at?: string
          go_live?: string
          id?: string
          initiative_id?: string | null
          note?: string
          org_unit_id?: string
          status?: string
          tool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_tool_coverage_capability_id_fkey"
            columns: ["capability_id"]
            isOneToOne: false
            referencedRelation: "tech_capabilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_tool_coverage_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "tech_initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_tool_coverage_org_unit_id_fkey"
            columns: ["org_unit_id"]
            isOneToOne: false
            referencedRelation: "mdm_org_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_tool_coverage_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tech_tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_tool_metrics: {
        Row: {
          id: string
          metric: string
          period: string
          source: string
          tool_id: string
          unit: string
          value: number
        }
        Insert: {
          id?: string
          metric: string
          period: string
          source: string
          tool_id: string
          unit?: string
          value?: number
        }
        Update: {
          id?: string
          metric?: string
          period?: string
          source?: string
          tool_id?: string
          unit?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "tech_tool_metrics_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tech_tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_tools: {
        Row: {
          capabilities: Json
          category: string
          created_at: string
          description: string
          environment: string
          id: string
          lifecycle: string
          name: string
          owner: string
          owner_id: string | null
          squad_id: string | null
          status: string
          zone: string
        }
        Insert: {
          capabilities?: Json
          category?: string
          created_at?: string
          description?: string
          environment?: string
          id?: string
          lifecycle?: string
          name: string
          owner?: string
          owner_id?: string | null
          squad_id?: string | null
          status?: string
          zone?: string
        }
        Update: {
          capabilities?: Json
          category?: string
          created_at?: string
          description?: string
          environment?: string
          id?: string
          lifecycle?: string
          name?: string
          owner?: string
          owner_id?: string | null
          squad_id?: string | null
          status?: string
          zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_tools_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_tools_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "tech_squads"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_training_assignments: {
        Row: {
          completed_at: string | null
          due_date: string
          id: string
          person_id: string
          training_id: string
        }
        Insert: {
          completed_at?: string | null
          due_date?: string
          id?: string
          person_id: string
          training_id: string
        }
        Update: {
          completed_at?: string | null
          due_date?: string
          id?: string
          person_id?: string
          training_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_training_assignments_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tech_training_assignments_training_id_fkey"
            columns: ["training_id"]
            isOneToOne: false
            referencedRelation: "tech_trainings"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_trainings: {
        Row: {
          category: string
          hours: number
          id: string
          mandatory: boolean
          name: string
          provider: string
        }
        Insert: {
          category?: string
          hours?: number
          id?: string
          mandatory?: boolean
          name: string
          provider?: string
        }
        Update: {
          category?: string
          hours?: number
          id?: string
          mandatory?: boolean
          name?: string
          provider?: string
        }
        Relationships: []
      }
      tech_tribes: {
        Row: {
          created_at: string
          id: string
          lead_id: string | null
          mission: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          lead_id?: string | null
          mission?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          lead_id?: string | null
          mission?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "tech_tribes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "tech_people"
            referencedColumns: ["id"]
          },
        ]
      }
      tech_versions: {
        Row: {
          area: string
          current: number
          open: boolean
          updated_at: string
        }
        Insert: {
          area: string
          current?: number
          open?: boolean
          updated_at?: string
        }
        Update: {
          area?: string
          current?: number
          open?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendor_invoices: {
        Row: {
          amount: number
          created_at: string
          currency: string
          due_date: string | null
          file_name: string
          file_path: string
          id: string
          match_note: string
          number: string
          paid_at: string | null
          purchase_id: string
          quantity: number
          status: string
          supplier_id: string
          unit_price: number
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          due_date?: string | null
          file_name?: string
          file_path?: string
          id: string
          match_note?: string
          number: string
          paid_at?: string | null
          purchase_id: string
          quantity: number
          status: string
          supplier_id: string
          unit_price: number
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          due_date?: string | null
          file_name?: string
          file_path?: string
          id?: string
          match_note?: string
          number?: string
          paid_at?: string | null
          purchase_id?: string
          quantity?: number
          status?: string
          supplier_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "vendor_invoices_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "requestor_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_messages: {
        Row: {
          author: string
          body: string
          created_at: string
          event_id: string | null
          id: string
          purchase_id: string | null
          side: string
        }
        Insert: {
          author: string
          body: string
          created_at?: string
          event_id?: string | null
          id?: string
          purchase_id?: string | null
          side: string
        }
        Update: {
          author?: string
          body?: string
          created_at?: string
          event_id?: string | null
          id?: string
          purchase_id?: string | null
          side?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_messages_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "requestor_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_po_events: {
        Row: {
          created_at: string
          delivery_date: string | null
          id: string
          kind: string
          note: string
          purchase_id: string
          quantity: number | null
          supplier_id: string
          tracking: string
        }
        Insert: {
          created_at?: string
          delivery_date?: string | null
          id?: string
          kind: string
          note?: string
          purchase_id: string
          quantity?: number | null
          supplier_id: string
          tracking?: string
        }
        Update: {
          created_at?: string
          delivery_date?: string | null
          id?: string
          kind?: string
          note?: string
          purchase_id?: string
          quantity?: number | null
          supplier_id?: string
          tracking?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_po_events_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "requestor_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mdm_apply_payload: {
        Args: { p_entity: string; p_id: string; p_payload: Json }
        Returns: undefined
      }
      mdm_decide: {
        Args: {
          p_by: string
          p_change: string
          p_decision: string
          p_reason: string
        }
        Returns: string
      }
      mdm_dismiss_inbound: { Args: { p_event: string }; Returns: undefined }
      mdm_distribute: {
        Args: { p_external_id: string; p_link: string }
        Returns: {
          created_at: string
          entity: string
          entity_id: string
          error: string
          external_id: string
          id: string
          last_sent_at: string | null
          status: string
          system_id: string
        }
        SetofOptions: {
          from: "*"
          to: "mdm_system_links"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mdm_inbound_to_change: {
        Args: { p_event: string; p_zone_step: boolean }
        Returns: string
      }
      mdm_onboarding_cancel: {
        Args: { p_by: string; p_id: string }
        Returns: undefined
      }
      mdm_onboarding_missing: { Args: { a: Json; d: Json }; Returns: string[] }
      mdm_onboarding_resend: {
        Args: { p_by: string; p_id: string }
        Returns: undefined
      }
      mdm_request_vendor: {
        Args: {
          p_by: string
          p_category: string
          p_company: string
          p_contact: string
          p_country: string
          p_email: string
          p_need: string
          p_targets: Json
          p_zone: string
          p_zone_step: boolean
        }
        Returns: string
      }
      mdm_resubmit: {
        Args: {
          p_by: string
          p_change: string
          p_payload: Json
          p_targets: Json
        }
        Returns: undefined
      }
      mdm_submit: {
        Args: {
          p_action: string
          p_by: string
          p_entity: string
          p_entity_id: string
          p_justification: string
          p_payload: Json
          p_targets: Json
          p_zone_step: boolean
        }
        Returns: string
      }
      mdm_vendor_login: {
        Args: { p_code: string; p_email: string }
        Returns: Json
      }
      mdm_vendor_save: {
        Args: { p_answers: Json; p_documents: Json; p_id: string }
        Returns: undefined
      }
      mdm_vendor_submit: { Args: { p_id: string }; Returns: string }
      ops_approve_on_behalf: {
        Args: { p_id: string; p_reason: string }
        Returns: string
      }
      ops_award_supplier: {
        Args: {
          p_id: string
          p_note: string
          p_price: number
          p_supplier: string
        }
        Returns: string
      }
      ops_decide_change: {
        Args: { p_accept: boolean; p_id: string; p_reason: string }
        Returns: string
      }
      ops_payment_run_cancel: { Args: { p_run: string }; Returns: undefined }
      ops_payment_run_create: {
        Args: { p_by: string; p_invoices: Json }
        Returns: string
      }
      ops_payment_run_release: { Args: { p_run: string }; Returns: string }
      ops_po_close: {
        Args: { p_id: string; p_mode: string; p_reason: string }
        Returns: string
      }
      ops_po_edit_draft: {
        Args: {
          p_delivery: string
          p_id: string
          p_price: number
          p_quantity: number
        }
        Returns: string
      }
      ops_po_release: { Args: { p_id: string }; Returns: string }
      ops_receive: {
        Args: { p_id: string; p_note: string; p_quantity: number }
        Returns: string
      }
      ops_return_pr: {
        Args: { p_id: string; p_reason: string }
        Returns: string
      }
      ops_reverse_receipt: {
        Args: { p_reason: string; p_receipt: string }
        Returns: string
      }
      requestor_claim_admin: { Args: never; Returns: boolean }
      requestor_create_po: {
        Args: { p_id: string }
        Returns: {
          category: string
          country: string
          created_at: string
          currency: string
          delivery_date: string
          history: Json
          id: string
          justification: string
          material_id: string | null
          off_catalog: boolean
          operation: string
          org_unit_id: string | null
          po_number: string | null
          po_status: string
          pr_number: string
          quantity: number
          received_quantity: number
          requester_email: string
          rule_id: string | null
          rule_name: string
          stage: string
          status: string
          supplier: string
          supplier_id: string | null
          thread_id: string | null
          title: string
          unit: string
          unit_price: number
          user_id: string
          value_usd: number
          vendor_status: string
          zone: string
        }
        SetofOptions: {
          from: "*"
          to: "requestor_purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      requestor_decide: {
        Args: { p_decision: string; p_id: string; p_reason?: string }
        Returns: {
          category: string
          country: string
          created_at: string
          currency: string
          delivery_date: string
          history: Json
          id: string
          justification: string
          material_id: string | null
          off_catalog: boolean
          operation: string
          org_unit_id: string | null
          po_number: string | null
          po_status: string
          pr_number: string
          quantity: number
          received_quantity: number
          requester_email: string
          rule_id: string | null
          rule_name: string
          stage: string
          status: string
          supplier: string
          supplier_id: string | null
          thread_id: string | null
          title: string
          unit: string
          unit_price: number
          user_id: string
          value_usd: number
          vendor_status: string
          zone: string
        }
        SetofOptions: {
          from: "*"
          to: "requestor_purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      requestor_fx: { Args: { p_currency: string }; Returns: number }
      requestor_is_admin: { Args: never; Returns: boolean }
      requestor_is_buyer: { Args: { p_zone: string }; Returns: boolean }
      requestor_is_step_approver: {
        Args: { p_purchase: string }
        Returns: boolean
      }
      requestor_match_rule: {
        Args: {
          p_category: string
          p_country: string
          p_off: boolean
          p_value: number
          p_zone: string
        }
        Returns: {
          active: boolean
          category: string
          country: string
          created_at: string
          id: string
          max_usd: number | null
          min_usd: number
          name: string
          off_catalog: boolean | null
          priority: number
          steps: Json
          zone: string
        }
        SetofOptions: {
          from: "*"
          to: "requestor_rules"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      requestor_me: { Args: never; Returns: string }
      requestor_owns: { Args: { p_purchase: string }; Returns: boolean }
      requestor_preview_rule: {
        Args: {
          p_category: string
          p_country: string
          p_currency: string
          p_off: boolean
          p_value: number
          p_zone: string
        }
        Returns: Json
      }
      requestor_submit: {
        Args: {
          p_delivery?: string
          p_id: string
          p_justification?: string
          p_quantity?: number
          p_unit_price?: number
        }
        Returns: {
          category: string
          country: string
          created_at: string
          currency: string
          delivery_date: string
          history: Json
          id: string
          justification: string
          material_id: string | null
          off_catalog: boolean
          operation: string
          org_unit_id: string | null
          po_number: string | null
          po_status: string
          pr_number: string
          quantity: number
          received_quantity: number
          requester_email: string
          rule_id: string | null
          rule_name: string
          stage: string
          status: string
          supplier: string
          supplier_id: string | null
          thread_id: string | null
          title: string
          unit: string
          unit_price: number
          user_id: string
          value_usd: number
          vendor_status: string
          zone: string
        }
        SetofOptions: {
          from: "*"
          to: "requestor_purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      requestor_transition: {
        Args: {
          p_action: string
          p_id: string
          p_note?: string
          p_quantity?: number
        }
        Returns: {
          category: string
          country: string
          created_at: string
          currency: string
          delivery_date: string
          history: Json
          id: string
          justification: string
          material_id: string | null
          off_catalog: boolean
          operation: string
          org_unit_id: string | null
          po_number: string | null
          po_status: string
          pr_number: string
          quantity: number
          received_quantity: number
          requester_email: string
          rule_id: string | null
          rule_name: string
          stage: string
          status: string
          supplier: string
          supplier_id: string | null
          thread_id: string | null
          title: string
          unit: string
          unit_price: number
          user_id: string
          value_usd: number
          vendor_status: string
          zone: string
        }
        SetofOptions: {
          from: "*"
          to: "requestor_purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sourcing_answer: {
        Args: { p_answer: string; p_id: string }
        Returns: undefined
      }
      sourcing_ask: {
        Args: { p_event: string; p_question: string; p_supplier: string }
        Returns: undefined
      }
      sourcing_award: {
        Args: { p_event: string; p_note: string; p_supplier: string }
        Returns: undefined
      }
      sourcing_bid_submit: {
        Args: {
          p_event: string
          p_lead: number
          p_note: string
          p_prices: Json
          p_supplier: string
        }
        Returns: number
      }
      sourcing_close: { Args: { p_event: string }; Returns: undefined }
      sourcing_create: {
        Args: {
          p_by: string
          p_category: string
          p_deadline: string
          p_description: string
          p_lines: Json
          p_suppliers: Json
          p_title: string
          p_weights: Json
          p_zone: string
        }
        Returns: string
      }
      sourcing_respond: {
        Args: { p_accept: boolean; p_event: string; p_supplier: string }
        Returns: undefined
      }
      tech_can_edit_tool: { Args: { p_tool: string }; Returns: boolean }
      tech_direct_sql: { Args: never; Returns: boolean }
      tech_is_admin: { Args: never; Returns: boolean }
      tech_is_ppm: { Args: never; Returns: boolean }
      tech_me_person: { Args: never; Returns: string }
      tech_open_next_version: { Args: { p_area: string }; Returns: number }
      tech_set_admin: {
        Args: { p_admin: boolean; p_person: string }
        Returns: undefined
      }
      tech_set_ppm: {
        Args: { p_person: string; p_ppm: boolean }
        Returns: undefined
      }
      tech_set_version: {
        Args: { p_area: string; p_current: number; p_open: boolean }
        Returns: undefined
      }
      tech_star_target: {
        Args: { p_id: string; p_star: boolean }
        Returns: undefined
      }
      vendor_invoice_attach: {
        Args: {
          p_id: string
          p_name: string
          p_path: string
          p_supplier: string
        }
        Returns: undefined
      }
      vendor_invoice_decide: {
        Args: { p_decision: string; p_id: string; p_reason: string }
        Returns: string
      }
      vendor_invoice_submit: {
        Args: {
          p_number: string
          p_price: number
          p_purchase: string
          p_qty: number
          p_supplier: string
        }
        Returns: {
          amount: number
          created_at: string
          currency: string
          due_date: string | null
          file_name: string
          file_path: string
          id: string
          match_note: string
          number: string
          paid_at: string | null
          purchase_id: string
          quantity: number
          status: string
          supplier_id: string
          unit_price: number
        }
        SetofOptions: {
          from: "*"
          to: "vendor_invoices"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      vendor_message_post: {
        Args: {
          p_author: string
          p_body: string
          p_event: string
          p_purchase: string
          p_side: string
        }
        Returns: undefined
      }
      vendor_pay: { Args: { p_id: string }; Returns: string }
      vendor_po_action: {
        Args: {
          p_action: string
          p_date: string
          p_id: string
          p_note: string
          p_qty: number
          p_supplier: string
          p_tracking: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
