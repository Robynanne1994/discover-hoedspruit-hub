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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      admin_user_notes: {
        Row: {
          created_at: string
          note: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      apns_token_cache: {
        Row: {
          id: number
          issued_at: string
          key_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          issued_at: string
          key_id: string
          token: string
        }
        Update: {
          id?: number
          issued_at?: string
          key_id?: string
          token?: string
        }
        Relationships: []
      }
      app_update_broadcasts: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          pushed_count: number
          recipient_count: number
          sent_by: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          pushed_count?: number
          recipient_count?: number
          sent_by?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          pushed_count?: number
          recipient_count?: number
          sent_by?: string | null
          title?: string
        }
        Relationships: []
      }
      articles: {
        Row: {
          author: string | null
          body: string
          category: string
          created_at: string
          excerpt: string | null
          id: string
          image_url: string | null
          is_featured: boolean
          is_published: boolean
          published_at: string
          read_time: number | null
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          body: string
          category: string
          created_at?: string
          excerpt?: string | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          published_at?: string
          read_time?: number | null
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          author?: string | null
          body?: string
          category?: string
          created_at?: string
          excerpt?: string | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          published_at?: string
          read_time?: number | null
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      atm_bank_images: {
        Row: {
          bank: string
          created_at: string
          image_url: string
        }
        ComputedFields: never
        Insert: {
          bank: string
          created_at?: string
          image_url: string
        }
        Update: {
          bank?: string
          created_at?: string
          image_url?: string
        }
        Relationships: []
      }
      atms: {
        Row: {
          address: string | null
          area: string | null
          atm_name: string
          bank: string
          created_at: string
          google_maps_link: string | null
          google_place_id: string | null
          host_listing: string | null
          id: string
          is_active: boolean
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          area?: string | null
          atm_name: string
          bank: string
          created_at?: string
          google_maps_link?: string | null
          google_place_id?: string | null
          host_listing?: string | null
          id?: string
          is_active?: boolean
        }
        Update: {
          address?: string | null
          area?: string | null
          atm_name?: string
          bank?: string
          created_at?: string
          google_maps_link?: string | null
          google_place_id?: string | null
          host_listing?: string | null
          id?: string
          is_active?: boolean
        }
        Relationships: []
      }
      been_here: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "been_here_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_authorizations: {
        Row: {
          authorization_code: string
          email: string
          subscription_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authorization_code: string
          email: string
          subscription_id: string
          updated_at?: string
        }
        Update: {
          authorization_code?: string
          email?: string
          subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_authorizations_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: true
            referencedRelation: "business_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      bush_telegraph_resources: {
        Row: {
          admin_name: string | null
          admins: NonNullable<Json>
          associated_business_id: string | null
          auto_activate_on_image: boolean
          created_at: string
          cta_label: string | null
          description: string | null
          detail_image_url: string | null
          homepage_image_url: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          meta: string | null
          meta_2: string | null
          platform: string
          post_frequency: string | null
          qr_image_url: string | null
          resource_type: string
          saved_image_url: string | null
          search_image_url: string | null
          since_year: number | null
          slug: string | null
          sort_order: number
          tag_1: string | null
          tag_2: string | null
          title: string
          title_override: string | null
          updated_at: string
          url: string
          years_running: number | null
        }
        ComputedFields: never
        Insert: {
          admin_name?: string | null
          admins?: NonNullable<Json>
          associated_business_id?: string | null
          auto_activate_on_image?: boolean
          created_at?: string
          cta_label?: string | null
          description?: string | null
          detail_image_url?: string | null
          homepage_image_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          meta?: string | null
          meta_2?: string | null
          platform: string
          post_frequency?: string | null
          qr_image_url?: string | null
          resource_type?: string
          saved_image_url?: string | null
          search_image_url?: string | null
          since_year?: number | null
          slug?: string | null
          sort_order?: number
          tag_1?: string | null
          tag_2?: string | null
          title: string
          title_override?: string | null
          updated_at?: string
          url: string
          years_running?: number | null
        }
        Update: {
          admin_name?: string | null
          admins?: NonNullable<Json>
          associated_business_id?: string | null
          auto_activate_on_image?: boolean
          created_at?: string
          cta_label?: string | null
          description?: string | null
          detail_image_url?: string | null
          homepage_image_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          meta?: string | null
          meta_2?: string | null
          platform?: string
          post_frequency?: string | null
          qr_image_url?: string | null
          resource_type?: string
          saved_image_url?: string | null
          search_image_url?: string | null
          since_year?: number | null
          slug?: string | null
          sort_order?: number
          tag_1?: string | null
          tag_2?: string | null
          title?: string
          title_override?: string | null
          updated_at?: string
          url?: string
          years_running?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bush_telegraph_resources_associated_business_id_fkey"
            columns: ["associated_business_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      business_accounts: {
        Row: {
          business_name: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          id: string
          subscription_status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_name?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          subscription_status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          business_name?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          subscription_status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      business_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          kind: string
          link: string | null
          push: boolean
          push_sent_at: string | null
          ref_id: string | null
          ref_ids: string[]
          ref_table: string | null
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind: string
          link?: string | null
          push?: boolean
          push_sent_at?: string | null
          ref_id?: string | null
          ref_ids?: string[]
          ref_table?: string | null
          status: string
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          link?: string | null
          push?: boolean
          push_sent_at?: string | null
          ref_id?: string | null
          ref_ids?: string[]
          ref_table?: string | null
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      business_subscriptions: {
        Row: {
          amount_cents: number
          anchor_day: number | null
          cancel_requested_at: string | null
          card_brand: string | null
          card_last4: string | null
          cooling_off_waived_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          end_reason: string | null
          ended_at: string | null
          id: string
          last_attempt_on: string | null
          listing_id: string
          locked_on: string | null
          next_charge_on: string | null
          owner_id: string
          plan_interval: string
          renew_yearly: boolean
          retry_count: number
          status: string
          tier: string
          updated_at: string
          year_end_notice_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          anchor_day?: number | null
          cancel_requested_at?: string | null
          card_brand?: string | null
          card_last4?: string | null
          cooling_off_waived_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          last_attempt_on?: string | null
          listing_id: string
          locked_on?: string | null
          next_charge_on?: string | null
          owner_id: string
          plan_interval?: string
          renew_yearly?: boolean
          retry_count?: number
          status?: string
          tier?: string
          updated_at?: string
          year_end_notice_sent_at?: string | null
        }
        Update: {
          amount_cents?: number
          anchor_day?: number | null
          cancel_requested_at?: string | null
          card_brand?: string | null
          card_last4?: string | null
          cooling_off_waived_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          last_attempt_on?: string | null
          listing_id?: string
          locked_on?: string | null
          next_charge_on?: string | null
          owner_id?: string
          plan_interval?: string
          renew_yearly?: boolean
          retry_count?: number
          status?: string
          tier?: string
          updated_at?: string
          year_end_notice_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_subscriptions_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      business_testers: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string
          id: string
          image_url: string | null
          is_quick_category: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          image_url?: string | null
          is_quick_category?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          image_url?: string | null
          is_quick_category?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      claim_requests: {
        Row: {
          admin_note: string | null
          claimant_name: string | null
          claimant_role: string | null
          created_at: string
          email_verified: boolean
          id: string
          listing_id: string
          note: string | null
          proof_contact: string | null
          proof_deleted_at: string | null
          proof_files: string[]
          resolved_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          claimant_name?: string | null
          claimant_role?: string | null
          created_at?: string
          email_verified?: boolean
          id?: string
          listing_id: string
          note?: string | null
          proof_contact?: string | null
          proof_deleted_at?: string | null
          proof_files?: string[]
          resolved_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          claimant_name?: string | null
          claimant_role?: string | null
          created_at?: string
          email_verified?: boolean
          id?: string
          listing_id?: string
          note?: string | null
          proof_contact?: string | null
          proof_deleted_at?: string | null
          proof_files?: string[]
          resolved_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "claim_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_items: {
        Row: {
          collection_id: string
          created_at: string
          id: string
          listing_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          created_at?: string
          id?: string
          listing_id: string
        }
        Update: {
          collection_id?: string
          created_at?: string
          id?: string
          listing_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_items_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message: string
          name: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      email_verification_codes: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          last_sent_at: string
          purpose: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          last_sent_at?: string
          purpose: string
          user_id: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          last_sent_at?: string
          purpose?: string
          user_id?: string
        }
        Relationships: []
      }
      event_exchange_rates: {
        Row: {
          currency: string
          fetched_at: string
          rate_date: string
          zar_per_unit: number
        }
        ComputedFields: never
        Insert: {
          currency: string
          fetched_at?: string
          rate_date: string
          zar_per_unit: number
        }
        Update: {
          currency?: string
          fetched_at?: string
          rate_date?: string
          zar_per_unit?: number
        }
        Relationships: []
      }
      event_hosts: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          link: string | null
          name: string
          subtitle: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          link?: string | null
          name: string
          subtitle?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          link?: string | null
          name?: string
          subtitle?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      event_price_backups: {
        Row: {
          backed_up_at: string
          event_id: string
          price: string | null
          price_notes: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          backed_up_at?: string
          event_id: string
          price?: string | null
          price_notes?: string[]
          title: string
        }
        Update: {
          backed_up_at?: string
          event_id?: string
          price?: string | null
          price_notes?: string[]
          title?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          additional_email_labels: string[]
          additional_emails: string[]
          additional_phone_labels: string[]
          additional_phones: string[]
          additional_whatsapp_labels: string[]
          additional_whatsapps: string[]
          auto_activate_on_image: boolean
          booking_link: string | null
          booking_link_label: string | null
          booking_link_type: string | null
          business_id: string | null
          business_ids: string[] | null
          contact_email: string | null
          contact_phone: string | null
          contact_whatsapp: string | null
          created_at: string
          date: string
          description: string | null
          detail_image_url: string | null
          email_label: string | null
          end_date: string | null
          end_time: string | null
          extra_hosts: NonNullable<Json>
          featured_position: number | null
          gallery_images: string[] | null
          google_maps_link: string | null
          homepage_image_url: string | null
          hosted_by_image_url: string | null
          hosted_by_image_url_2: string | null
          hosted_by_image_url_3: string | null
          hosted_by_link: string | null
          hosted_by_link_2: string | null
          hosted_by_link_3: string | null
          hosted_by_listing_id: string | null
          hosted_by_listing_id_2: string | null
          hosted_by_listing_id_3: string | null
          hosted_by_name: string | null
          hosted_by_name_2: string | null
          hosted_by_name_3: string | null
          hosted_by_subtitle: string | null
          hosted_by_subtitle_2: string | null
          hosted_by_subtitle_3: string | null
          id: string
          image_url: string | null
          included: string[]
          is_active: boolean
          is_featured: boolean
          location: string | null
          not_included: string[]
          notes: string[]
          performances: Json | null
          phone_label: string | null
          poster_image_url: string | null
          price: string | null
          price_amount: number | null
          price_currency: string | null
          price_notes: string[]
          price_options: string[]
          price_options_label: string[]
          price_prefix: string | null
          recurrence: string | null
          recurrence_exclusions: string[]
          saved_image_url: string | null
          schedule: string[]
          schedule_label: string[]
          search_image_url: string | null
          social_media_label: string | null
          social_media_link: string | null
          start_date: string | null
          start_time: string | null
          sub_tag_1: string | null
          sub_tag_2: string | null
          tag: string | null
          title: string
          title_override: string | null
          updated_at: string
          whatsapp_label: string | null
        }
        ComputedFields: never
        Insert: {
          additional_email_labels?: string[]
          additional_emails?: string[]
          additional_phone_labels?: string[]
          additional_phones?: string[]
          additional_whatsapp_labels?: string[]
          additional_whatsapps?: string[]
          auto_activate_on_image?: boolean
          booking_link?: string | null
          booking_link_label?: string | null
          booking_link_type?: string | null
          business_id?: string | null
          business_ids?: string[] | null
          contact_email?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          date: string
          description?: string | null
          detail_image_url?: string | null
          email_label?: string | null
          end_date?: string | null
          end_time?: string | null
          extra_hosts?: NonNullable<Json>
          featured_position?: number | null
          gallery_images?: string[] | null
          google_maps_link?: string | null
          homepage_image_url?: string | null
          hosted_by_image_url?: string | null
          hosted_by_image_url_2?: string | null
          hosted_by_image_url_3?: string | null
          hosted_by_link?: string | null
          hosted_by_link_2?: string | null
          hosted_by_link_3?: string | null
          hosted_by_listing_id?: string | null
          hosted_by_listing_id_2?: string | null
          hosted_by_listing_id_3?: string | null
          hosted_by_name?: string | null
          hosted_by_name_2?: string | null
          hosted_by_name_3?: string | null
          hosted_by_subtitle?: string | null
          hosted_by_subtitle_2?: string | null
          hosted_by_subtitle_3?: string | null
          id?: string
          image_url?: string | null
          included?: string[]
          is_active?: boolean
          is_featured?: boolean
          location?: string | null
          not_included?: string[]
          notes?: string[]
          performances?: Json | null
          phone_label?: string | null
          poster_image_url?: string | null
          price?: string | null
          price_amount?: number | null
          price_currency?: string | null
          price_notes?: string[]
          price_options?: string[]
          price_options_label?: string[]
          price_prefix?: string | null
          recurrence?: string | null
          recurrence_exclusions?: string[]
          saved_image_url?: string | null
          schedule?: string[]
          schedule_label?: string[]
          search_image_url?: string | null
          social_media_label?: string | null
          social_media_link?: string | null
          start_date?: string | null
          start_time?: string | null
          sub_tag_1?: string | null
          sub_tag_2?: string | null
          tag?: string | null
          title: string
          title_override?: string | null
          updated_at?: string
          whatsapp_label?: string | null
        }
        Update: {
          additional_email_labels?: string[]
          additional_emails?: string[]
          additional_phone_labels?: string[]
          additional_phones?: string[]
          additional_whatsapp_labels?: string[]
          additional_whatsapps?: string[]
          auto_activate_on_image?: boolean
          booking_link?: string | null
          booking_link_label?: string | null
          booking_link_type?: string | null
          business_id?: string | null
          business_ids?: string[] | null
          contact_email?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          date?: string
          description?: string | null
          detail_image_url?: string | null
          email_label?: string | null
          end_date?: string | null
          end_time?: string | null
          extra_hosts?: NonNullable<Json>
          featured_position?: number | null
          gallery_images?: string[] | null
          google_maps_link?: string | null
          homepage_image_url?: string | null
          hosted_by_image_url?: string | null
          hosted_by_image_url_2?: string | null
          hosted_by_image_url_3?: string | null
          hosted_by_link?: string | null
          hosted_by_link_2?: string | null
          hosted_by_link_3?: string | null
          hosted_by_listing_id?: string | null
          hosted_by_listing_id_2?: string | null
          hosted_by_listing_id_3?: string | null
          hosted_by_name?: string | null
          hosted_by_name_2?: string | null
          hosted_by_name_3?: string | null
          hosted_by_subtitle?: string | null
          hosted_by_subtitle_2?: string | null
          hosted_by_subtitle_3?: string | null
          id?: string
          image_url?: string | null
          included?: string[]
          is_active?: boolean
          is_featured?: boolean
          location?: string | null
          not_included?: string[]
          notes?: string[]
          performances?: Json | null
          phone_label?: string | null
          poster_image_url?: string | null
          price?: string | null
          price_amount?: number | null
          price_currency?: string | null
          price_notes?: string[]
          price_options?: string[]
          price_options_label?: string[]
          price_prefix?: string | null
          recurrence?: string | null
          recurrence_exclusions?: string[]
          saved_image_url?: string | null
          schedule?: string[]
          schedule_label?: string[]
          search_image_url?: string | null
          social_media_label?: string | null
          social_media_link?: string | null
          start_date?: string | null
          start_time?: string | null
          sub_tag_1?: string | null
          sub_tag_2?: string | null
          tag?: string | null
          title?: string
          title_override?: string | null
          updated_at?: string
          whatsapp_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_hosted_by_listing_id_2_fkey"
            columns: ["hosted_by_listing_id_2"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_hosted_by_listing_id_3_fkey"
            columns: ["hosted_by_listing_id_3"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_hosted_by_listing_id_fkey"
            columns: ["hosted_by_listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      events_pending: {
        Row: {
          admin_note: string | null
          billing: string | null
          billing_month: string | null
          created_at: string
          created_item_id: string | null
          event_id: string | null
          feature_requested: boolean
          id: string
          listing_id: string | null
          owner_id: string
          payload: NonNullable<Json>
          payment_status: string | null
          poster_path: string | null
          resolved_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          billing?: string | null
          billing_month?: string | null
          created_at?: string
          created_item_id?: string | null
          event_id?: string | null
          feature_requested?: boolean
          id?: string
          listing_id?: string | null
          owner_id: string
          payload?: NonNullable<Json>
          payment_status?: string | null
          poster_path?: string | null
          resolved_at?: string | null
          status?: string
        }
        Update: {
          admin_note?: string | null
          billing?: string | null
          billing_month?: string | null
          created_at?: string
          created_item_id?: string | null
          event_id?: string | null
          feature_requested?: boolean
          id?: string
          listing_id?: string | null
          owner_id?: string
          payload?: NonNullable<Json>
          payment_status?: string | null
          poster_path?: string | null
          resolved_at?: string | null
          status?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          created_at: string
          id: string
          is_visible: boolean
          question: string
          section: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          is_visible?: boolean
          question: string
          section: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          question?: string
          section?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      favourites: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      feature_requests: {
        Row: {
          admin_note: string | null
          category_id: string | null
          created_at: string
          feature_end: string | null
          feature_start: string | null
          id: string
          item_id: string | null
          item_type: string
          listing_id: string | null
          owner_id: string
          payment_intent_id: string | null
          payment_status: string | null
          pending_id: string | null
          placement: string | null
          price_cents: number
          resolved_at: string | null
          status: string
          updated_at: string
          weeks: number | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          category_id?: string | null
          created_at?: string
          feature_end?: string | null
          feature_start?: string | null
          id?: string
          item_id?: string | null
          item_type: string
          listing_id?: string | null
          owner_id: string
          payment_intent_id?: string | null
          payment_status?: string | null
          pending_id?: string | null
          placement?: string | null
          price_cents?: number
          resolved_at?: string | null
          status?: string
          updated_at?: string
          weeks?: number | null
        }
        Update: {
          admin_note?: string | null
          category_id?: string | null
          created_at?: string
          feature_end?: string | null
          feature_start?: string | null
          id?: string
          item_id?: string | null
          item_type?: string
          listing_id?: string | null
          owner_id?: string
          payment_intent_id?: string | null
          payment_status?: string | null
          pending_id?: string | null
          placement?: string | null
          price_cents?: number
          resolved_at?: string | null
          status?: string
          updated_at?: string
          weeks?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "feature_requests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feature_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          admin_reply: string | null
          created_at: string
          feedback_type: string
          id: string
          image_url: string | null
          image_urls: string[] | null
          is_read: boolean
          message: string
          replied_at: string | null
          replied_by: string | null
          subject: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_reply?: string | null
          created_at?: string
          feedback_type: string
          id?: string
          image_url?: string | null
          image_urls?: string[] | null
          is_read?: boolean
          message: string
          replied_at?: string | null
          replied_by?: string | null
          subject?: string | null
          user_id: string
        }
        Update: {
          admin_reply?: string | null
          created_at?: string
          feedback_type?: string
          id?: string
          image_url?: string | null
          image_urls?: string[] | null
          is_read?: boolean
          message?: string
          replied_at?: string | null
          replied_by?: string | null
          subject?: string | null
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
          responded_at: string | null
          status: Database["public"]["Enums"]["follow_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["follow_status"]
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["follow_status"]
        }
        Relationships: []
      }
      fuel_stations: {
        Row: {
          area: string | null
          brand: string
          convenience_shop: boolean | null
          created_at: string
          distance_from_hoedspruit_km: number | null
          google_maps_link: string | null
          google_place_id: string | null
          google_rating: number | null
          google_reviews_count: number | null
          google_status: string | null
          id: string
          image_url: string | null
          is_active: boolean
          location: string | null
          phone: string | null
          title: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          brand?: string
          convenience_shop?: boolean | null
          created_at?: string
          distance_from_hoedspruit_km?: number | null
          google_maps_link?: string | null
          google_place_id?: string | null
          google_rating?: number | null
          google_reviews_count?: number | null
          google_status?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          location?: string | null
          phone?: string | null
          title: string
          type?: string | null
        }
        Update: {
          area?: string | null
          brand?: string
          convenience_shop?: boolean | null
          created_at?: string
          distance_from_hoedspruit_km?: number | null
          google_maps_link?: string | null
          google_place_id?: string | null
          google_rating?: number | null
          google_reviews_count?: number | null
          google_status?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          location?: string | null
          phone?: string | null
          title?: string
          type?: string | null
        }
        Relationships: []
      }
      gallery_import_log: {
        Row: {
          created_at: string
          errors: NonNullable<Json>
          event_id: string | null
          id: string
          imported_count: number
          listing_id: string | null
          mode: string | null
          new_urls: string[]
          requested_count: number
          special_id: string | null
          target: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          errors?: NonNullable<Json>
          event_id?: string | null
          id?: string
          imported_count?: number
          listing_id?: string | null
          mode?: string | null
          new_urls?: string[]
          requested_count?: number
          special_id?: string | null
          target?: string | null
        }
        Update: {
          created_at?: string
          errors?: NonNullable<Json>
          event_id?: string | null
          id?: string
          imported_count?: number
          listing_id?: string | null
          mode?: string | null
          new_urls?: string[]
          requested_count?: number
          special_id?: string | null
          target?: string | null
        }
        Relationships: []
      }
      icon_overrides: {
        Row: {
          id: string
          image_url: string
          slot: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          image_url: string
          slot: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          image_url?: string
          slot?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      internal_secrets: {
        Row: {
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          value: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      listing_categories: {
        Row: {
          card_primary_subcategory: string | null
          category_id: string
          id: string
          listing_id: string
        }
        ComputedFields: never
        Insert: {
          card_primary_subcategory?: string | null
          category_id: string
          id?: string
          listing_id: string
        }
        Update: {
          card_primary_subcategory?: string | null
          category_id?: string
          id?: string
          listing_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_categories_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_category_order: {
        Row: {
          category_id: string
          created_at: string
          id: string
          listing_id: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          listing_id: string
          position: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          listing_id?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_category_order_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_category_order_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_claim_codes: {
        Row: {
          attempts: number
          claim_id: string
          code_hash: string
          consumed_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          last_sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claim_id: string
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          last_sent_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          claim_id?: string
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          last_sent_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_claim_codes_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claim_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_edit_log: {
        Row: {
          created_at: string
          field: string
          id: string
          listing_id: string
          new_value: Json | null
          old_value: Json | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field: string
          id?: string
          listing_id: string
          new_value?: Json | null
          old_value?: Json | null
          source: string
          user_id: string
        }
        Update: {
          created_at?: string
          field?: string
          id?: string
          listing_id?: string
          new_value?: Json | null
          old_value?: Json | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_edit_log_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_edits_pending: {
        Row: {
          admin_note: string | null
          created_at: string
          field_set: string
          id: string
          listing_id: string
          owner_id: string
          payload: NonNullable<Json>
          resolved_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          field_set?: string
          id?: string
          listing_id: string
          owner_id: string
          payload?: NonNullable<Json>
          resolved_at?: string | null
          status?: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          field_set?: string
          id?: string
          listing_id?: string
          owner_id?: string
          payload?: NonNullable<Json>
          resolved_at?: string | null
          status?: string
        }
        Relationships: []
      }
      listing_managers: {
        Row: {
          approved_by: string | null
          claim_id: string | null
          created_at: string
          id: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          claim_id?: string | null
          created_at?: string
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          approved_by?: string | null
          claim_id?: string | null
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_managers_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claim_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_managers_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_sub_subcategories: {
        Row: {
          id: string
          listing_id: string
          sub_subcategory_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          listing_id: string
          sub_subcategory_id: string
        }
        Update: {
          id?: string
          listing_id?: string
          sub_subcategory_id?: string
        }
        Relationships: []
      }
      listing_subcategories: {
        Row: {
          id: string
          listing_id: string
          subcategory_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          listing_id: string
          subcategory_id: string
        }
        Update: {
          id?: string
          listing_id?: string
          subcategory_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_subcategories_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_subcategories_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          action_email_index: number
          action_phone_index: number
          action_website_index: number
          action_whatsapp_index: number
          additional_email_labels: string[]
          additional_emails: string[]
          additional_hours: Json | null
          additional_phone_labels: string[]
          additional_phones: string[]
          additional_website_labels: string[]
          additional_websites: string[]
          additional_whatsapp_labels: string[]
          additional_whatsapps: string[]
          after_hours_available: boolean | null
          air_conditioned: boolean | null
          airport_shuttle_free: boolean | null
          amenities: string[] | null
          app_links: string[]
          app_name: string | null
          appointment_policy: string | null
          auto_activate_on_image: boolean
          avg_price_per_couple_per_night: string | null
          avg_price_per_person_per_night: string | null
          breakfast_included: boolean | null
          business_owner_id: string | null
          business_started_year: number | null
          callout_fee: boolean | null
          card_image_url: string | null
          card_primary_subcategory: string | null
          category_id: string | null
          category_page_location: string | null
          cause: string | null
          child_friendly: boolean | null
          click_and_collect: boolean | null
          consultation_options: string[] | null
          contact_email_labels: string[]
          contact_emails: string[]
          created_at: string
          cuisine: string[] | null
          curio_or_gifts: boolean | null
          custom_text_1: string | null
          custom_text_2: string | null
          custom_text_3: string | null
          custom_title_1: string | null
          custom_title_2: string | null
          custom_title_3: string | null
          delivery_available: boolean | null
          description: string | null
          detail_image_url: string | null
          details_display_mode: NonNullable<Json>
          drive_through: boolean | null
          email: string | null
          email_label: string | null
          emergency_24hr: boolean | null
          event_types: string[]
          exclusive_use: boolean | null
          facebook: string | null
          first_live_at: string | null
          foods: string[]
          gallery_images: string[] | null
          good_for_kids: boolean | null
          good_to_know: string[] | null
          google_maps_link: string | null
          google_match_confidence: number | null
          google_place_id: string | null
          google_place_name: string | null
          google_rating: number | null
          google_reviews_count: number | null
          google_reviews_url: string | null
          google_sync_status: string | null
          google_synced_at: string | null
          has_aircon: boolean | null
          has_airport_shuttle: boolean | null
          has_bar: boolean | null
          has_beers_ciders: boolean | null
          has_breakfast: boolean | null
          has_champagne: boolean | null
          has_cocktails: boolean | null
          has_coffee: boolean | null
          has_craft_beer: boolean | null
          has_fitness_centre: boolean | null
          has_free_parking: boolean | null
          has_free_wifi: boolean | null
          has_iced_coffee: boolean | null
          has_laundry: boolean | null
          has_milkshakes: boolean | null
          has_mocktails: boolean | null
          has_restaurant: boolean | null
          has_room_service: boolean | null
          has_secure_parking: boolean | null
          has_smoothies: boolean | null
          has_spa: boolean | null
          has_swimming_pool: boolean | null
          has_toilet: boolean | null
          has_wifi: boolean | null
          has_wifi_accom: boolean | null
          has_wine_list: boolean | null
          high_chairs: boolean | null
          homepage_image_url: string | null
          id: string
          image_url: string | null
          impact: string | null
          instagram: string | null
          is_active: boolean
          is_featured: boolean
          is_franchise: boolean | null
          kids_menu: boolean | null
          kids_playground: boolean | null
          km_from_town: string | null
          latitude: number | null
          local_products: boolean | null
          location: string | null
          long_description: string | null
          longitude: number | null
          meal: string[] | null
          medical_aid: string[] | null
          menu_labels: string[]
          menus: string[]
          min_nights: number | null
          nappy_changing_station: boolean | null
          opening_hours: Json | null
          opening_hours_label: string | null
          order_online: boolean | null
          other_socials: string[]
          other_socials_labels: string[]
          parking_available: boolean | null
          patients: string[] | null
          payment_methods: string[] | null
          pets_allowed: boolean | null
          phone: string | null
          phone_label: string | null
          plant_types: string[] | null
          practitioners: string | null
          price_level: number | null
          price_range: string | null
          primary_product_categories: string[]
          product_categories: string[] | null
          property_type: string | null
          public_holiday_hours: string | null
          refresh_priority: string
          rooms_count: number | null
          saved_image_url: string | null
          search_image_url: string | null
          seating: string[] | null
          self_catering: string | null
          service_type: string[] | null
          services: string[] | null
          services_offered: string[] | null
          "shop_in-store": boolean | null
          shop_type: string | null
          show_attributes: boolean
          sleeps: number | null
          sleeps_children: number | null
          smoking_allowed: boolean | null
          special_hours_label: string | null
          special_open_hours: string | null
          specialities: string | null
          star_rating: number | null
          title: string
          title_override: string | null
          treatment_filters: string[] | null
          treatments: string[] | null
          updated_at: string
          venue_accommodation_sleeps: number | null
          venue_guest_capacity: number | null
          venue_indoor_outdoor: string | null
          venue_onsite_accommodation: boolean | null
          venue_setting_types: string[]
          venue_style_tags: string[]
          vibe: string[] | null
          visiting: string | null
          volunteering: string | null
          ways_to_give: string | null
          website: string | null
          website_label: string | null
          whatsapp: string | null
          whatsapp_cta_label: string | null
          whatsapp_label: string | null
          wheelchair_car_park: boolean | null
          wheelchair_entrance: boolean | null
          wheelchair_friendly: boolean | null
          wheelchair_seating: boolean | null
          wheelchair_toilet: boolean | null
        }
        ComputedFields: never
        Insert: {
          action_email_index?: number
          action_phone_index?: number
          action_website_index?: number
          action_whatsapp_index?: number
          additional_email_labels?: string[]
          additional_emails?: string[]
          additional_hours?: Json | null
          additional_phone_labels?: string[]
          additional_phones?: string[]
          additional_website_labels?: string[]
          additional_websites?: string[]
          additional_whatsapp_labels?: string[]
          additional_whatsapps?: string[]
          after_hours_available?: boolean | null
          air_conditioned?: boolean | null
          airport_shuttle_free?: boolean | null
          amenities?: string[] | null
          app_links?: string[]
          app_name?: string | null
          appointment_policy?: string | null
          auto_activate_on_image?: boolean
          avg_price_per_couple_per_night?: string | null
          avg_price_per_person_per_night?: string | null
          breakfast_included?: boolean | null
          business_owner_id?: string | null
          business_started_year?: number | null
          callout_fee?: boolean | null
          card_image_url?: string | null
          card_primary_subcategory?: string | null
          category_id?: string | null
          category_page_location?: string | null
          cause?: string | null
          child_friendly?: boolean | null
          click_and_collect?: boolean | null
          consultation_options?: string[] | null
          contact_email_labels?: string[]
          contact_emails?: string[]
          created_at?: string
          cuisine?: string[] | null
          curio_or_gifts?: boolean | null
          custom_text_1?: string | null
          custom_text_2?: string | null
          custom_text_3?: string | null
          custom_title_1?: string | null
          custom_title_2?: string | null
          custom_title_3?: string | null
          delivery_available?: boolean | null
          description?: string | null
          detail_image_url?: string | null
          details_display_mode?: NonNullable<Json>
          drive_through?: boolean | null
          email?: string | null
          email_label?: string | null
          emergency_24hr?: boolean | null
          event_types?: string[]
          exclusive_use?: boolean | null
          facebook?: string | null
          first_live_at?: string | null
          foods?: string[]
          gallery_images?: string[] | null
          good_for_kids?: boolean | null
          good_to_know?: string[] | null
          google_maps_link?: string | null
          google_match_confidence?: number | null
          google_place_id?: string | null
          google_place_name?: string | null
          google_rating?: number | null
          google_reviews_count?: number | null
          google_reviews_url?: string | null
          google_sync_status?: string | null
          google_synced_at?: string | null
          has_aircon?: boolean | null
          has_airport_shuttle?: boolean | null
          has_bar?: boolean | null
          has_beers_ciders?: boolean | null
          has_breakfast?: boolean | null
          has_champagne?: boolean | null
          has_cocktails?: boolean | null
          has_coffee?: boolean | null
          has_craft_beer?: boolean | null
          has_fitness_centre?: boolean | null
          has_free_parking?: boolean | null
          has_free_wifi?: boolean | null
          has_iced_coffee?: boolean | null
          has_laundry?: boolean | null
          has_milkshakes?: boolean | null
          has_mocktails?: boolean | null
          has_restaurant?: boolean | null
          has_room_service?: boolean | null
          has_secure_parking?: boolean | null
          has_smoothies?: boolean | null
          has_spa?: boolean | null
          has_swimming_pool?: boolean | null
          has_toilet?: boolean | null
          has_wifi?: boolean | null
          has_wifi_accom?: boolean | null
          has_wine_list?: boolean | null
          high_chairs?: boolean | null
          homepage_image_url?: string | null
          id?: string
          image_url?: string | null
          impact?: string | null
          instagram?: string | null
          is_active?: boolean
          is_featured?: boolean
          is_franchise?: boolean | null
          kids_menu?: boolean | null
          kids_playground?: boolean | null
          km_from_town?: string | null
          latitude?: number | null
          local_products?: boolean | null
          location?: string | null
          long_description?: string | null
          longitude?: number | null
          meal?: string[] | null
          medical_aid?: string[] | null
          menu_labels?: string[]
          menus?: string[]
          min_nights?: number | null
          nappy_changing_station?: boolean | null
          opening_hours?: Json | null
          opening_hours_label?: string | null
          order_online?: boolean | null
          other_socials?: string[]
          other_socials_labels?: string[]
          parking_available?: boolean | null
          patients?: string[] | null
          payment_methods?: string[] | null
          pets_allowed?: boolean | null
          phone?: string | null
          phone_label?: string | null
          plant_types?: string[] | null
          practitioners?: string | null
          price_level?: number | null
          price_range?: string | null
          primary_product_categories?: string[]
          product_categories?: string[] | null
          property_type?: string | null
          public_holiday_hours?: string | null
          refresh_priority?: string
          rooms_count?: number | null
          saved_image_url?: string | null
          search_image_url?: string | null
          seating?: string[] | null
          self_catering?: string | null
          service_type?: string[] | null
          services?: string[] | null
          services_offered?: string[] | null
          "shop_in-store"?: boolean | null
          shop_type?: string | null
          show_attributes?: boolean
          sleeps?: number | null
          sleeps_children?: number | null
          smoking_allowed?: boolean | null
          special_hours_label?: string | null
          special_open_hours?: string | null
          specialities?: string | null
          star_rating?: number | null
          title: string
          title_override?: string | null
          treatment_filters?: string[] | null
          treatments?: string[] | null
          updated_at?: string
          venue_accommodation_sleeps?: number | null
          venue_guest_capacity?: number | null
          venue_indoor_outdoor?: string | null
          venue_onsite_accommodation?: boolean | null
          venue_setting_types?: string[]
          venue_style_tags?: string[]
          vibe?: string[] | null
          visiting?: string | null
          volunteering?: string | null
          ways_to_give?: string | null
          website?: string | null
          website_label?: string | null
          whatsapp?: string | null
          whatsapp_cta_label?: string | null
          whatsapp_label?: string | null
          wheelchair_car_park?: boolean | null
          wheelchair_entrance?: boolean | null
          wheelchair_friendly?: boolean | null
          wheelchair_seating?: boolean | null
          wheelchair_toilet?: boolean | null
        }
        Update: {
          action_email_index?: number
          action_phone_index?: number
          action_website_index?: number
          action_whatsapp_index?: number
          additional_email_labels?: string[]
          additional_emails?: string[]
          additional_hours?: Json | null
          additional_phone_labels?: string[]
          additional_phones?: string[]
          additional_website_labels?: string[]
          additional_websites?: string[]
          additional_whatsapp_labels?: string[]
          additional_whatsapps?: string[]
          after_hours_available?: boolean | null
          air_conditioned?: boolean | null
          airport_shuttle_free?: boolean | null
          amenities?: string[] | null
          app_links?: string[]
          app_name?: string | null
          appointment_policy?: string | null
          auto_activate_on_image?: boolean
          avg_price_per_couple_per_night?: string | null
          avg_price_per_person_per_night?: string | null
          breakfast_included?: boolean | null
          business_owner_id?: string | null
          business_started_year?: number | null
          callout_fee?: boolean | null
          card_image_url?: string | null
          card_primary_subcategory?: string | null
          category_id?: string | null
          category_page_location?: string | null
          cause?: string | null
          child_friendly?: boolean | null
          click_and_collect?: boolean | null
          consultation_options?: string[] | null
          contact_email_labels?: string[]
          contact_emails?: string[]
          created_at?: string
          cuisine?: string[] | null
          curio_or_gifts?: boolean | null
          custom_text_1?: string | null
          custom_text_2?: string | null
          custom_text_3?: string | null
          custom_title_1?: string | null
          custom_title_2?: string | null
          custom_title_3?: string | null
          delivery_available?: boolean | null
          description?: string | null
          detail_image_url?: string | null
          details_display_mode?: NonNullable<Json>
          drive_through?: boolean | null
          email?: string | null
          email_label?: string | null
          emergency_24hr?: boolean | null
          event_types?: string[]
          exclusive_use?: boolean | null
          facebook?: string | null
          first_live_at?: string | null
          foods?: string[]
          gallery_images?: string[] | null
          good_for_kids?: boolean | null
          good_to_know?: string[] | null
          google_maps_link?: string | null
          google_match_confidence?: number | null
          google_place_id?: string | null
          google_place_name?: string | null
          google_rating?: number | null
          google_reviews_count?: number | null
          google_reviews_url?: string | null
          google_sync_status?: string | null
          google_synced_at?: string | null
          has_aircon?: boolean | null
          has_airport_shuttle?: boolean | null
          has_bar?: boolean | null
          has_beers_ciders?: boolean | null
          has_breakfast?: boolean | null
          has_champagne?: boolean | null
          has_cocktails?: boolean | null
          has_coffee?: boolean | null
          has_craft_beer?: boolean | null
          has_fitness_centre?: boolean | null
          has_free_parking?: boolean | null
          has_free_wifi?: boolean | null
          has_iced_coffee?: boolean | null
          has_laundry?: boolean | null
          has_milkshakes?: boolean | null
          has_mocktails?: boolean | null
          has_restaurant?: boolean | null
          has_room_service?: boolean | null
          has_secure_parking?: boolean | null
          has_smoothies?: boolean | null
          has_spa?: boolean | null
          has_swimming_pool?: boolean | null
          has_toilet?: boolean | null
          has_wifi?: boolean | null
          has_wifi_accom?: boolean | null
          has_wine_list?: boolean | null
          high_chairs?: boolean | null
          homepage_image_url?: string | null
          id?: string
          image_url?: string | null
          impact?: string | null
          instagram?: string | null
          is_active?: boolean
          is_featured?: boolean
          is_franchise?: boolean | null
          kids_menu?: boolean | null
          kids_playground?: boolean | null
          km_from_town?: string | null
          latitude?: number | null
          local_products?: boolean | null
          location?: string | null
          long_description?: string | null
          longitude?: number | null
          meal?: string[] | null
          medical_aid?: string[] | null
          menu_labels?: string[]
          menus?: string[]
          min_nights?: number | null
          nappy_changing_station?: boolean | null
          opening_hours?: Json | null
          opening_hours_label?: string | null
          order_online?: boolean | null
          other_socials?: string[]
          other_socials_labels?: string[]
          parking_available?: boolean | null
          patients?: string[] | null
          payment_methods?: string[] | null
          pets_allowed?: boolean | null
          phone?: string | null
          phone_label?: string | null
          plant_types?: string[] | null
          practitioners?: string | null
          price_level?: number | null
          price_range?: string | null
          primary_product_categories?: string[]
          product_categories?: string[] | null
          property_type?: string | null
          public_holiday_hours?: string | null
          refresh_priority?: string
          rooms_count?: number | null
          saved_image_url?: string | null
          search_image_url?: string | null
          seating?: string[] | null
          self_catering?: string | null
          service_type?: string[] | null
          services?: string[] | null
          services_offered?: string[] | null
          "shop_in-store"?: boolean | null
          shop_type?: string | null
          show_attributes?: boolean
          sleeps?: number | null
          sleeps_children?: number | null
          smoking_allowed?: boolean | null
          special_hours_label?: string | null
          special_open_hours?: string | null
          specialities?: string | null
          star_rating?: number | null
          title?: string
          title_override?: string | null
          treatment_filters?: string[] | null
          treatments?: string[] | null
          updated_at?: string
          venue_accommodation_sleeps?: number | null
          venue_guest_capacity?: number | null
          venue_indoor_outdoor?: string | null
          venue_onsite_accommodation?: boolean | null
          venue_setting_types?: string[]
          venue_style_tags?: string[]
          vibe?: string[] | null
          visiting?: string | null
          volunteering?: string | null
          ways_to_give?: string | null
          website?: string | null
          website_label?: string | null
          whatsapp?: string | null
          whatsapp_cta_label?: string | null
          whatsapp_label?: string | null
          wheelchair_car_park?: boolean | null
          wheelchair_entrance?: boolean | null
          wheelchair_friendly?: boolean | null
          wheelchair_seating?: boolean | null
          wheelchair_toilet?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "listings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      local_channel_platforms: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      moderation_actions: {
        Row: {
          action: string
          actor_admin_id: string | null
          created_at: string
          duration_days: number | null
          id: string
          reason: string | null
          related_report_id: string | null
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_admin_id?: string | null
          created_at?: string
          duration_days?: number | null
          id?: string
          reason?: string | null
          related_report_id?: string | null
          target_user_id: string
        }
        Update: {
          action?: string
          actor_admin_id?: string | null
          created_at?: string
          duration_days?: number | null
          id?: string
          reason?: string | null
          related_report_id?: string | null
          target_user_id?: string
        }
        Relationships: []
      }
      notification_groups: {
        Row: {
          created_at: string
          filter_type: string
          id: string
          label: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filter_type: string
          id?: string
          label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          filter_type?: string
          id?: string
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      notification_item_mappings: {
        Row: {
          created_at: string
          id: string
          item_id: string
          source_type: string
          source_value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          source_type: string
          source_value: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          source_type?: string
          source_value?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_item_mappings_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "notification_items"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_items: {
        Row: {
          created_at: string
          group_id: string
          id: string
          label: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          label: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          label?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "notification_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          community_activity: boolean
          community_follow_requests: boolean
          community_followers: boolean
          events_new: boolean
          events_new_categories: string[] | null
          events_reminders: boolean
          events_updates: boolean
          events_updates_scope: string
          hh_app_updates: boolean
          hh_tips: boolean
          id: string
          listings_new: boolean
          listings_new_categories: string[] | null
          listings_updates: boolean
          listings_updates_categories: string[] | null
          push_enabled: boolean
          specials_ending: boolean
          specials_new: boolean
          specials_new_categories: string[] | null
          specials_updates: boolean
          specials_updates_scope: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_activity?: boolean
          community_follow_requests?: boolean
          community_followers?: boolean
          events_new?: boolean
          events_new_categories?: string[] | null
          events_reminders?: boolean
          events_updates?: boolean
          events_updates_scope?: string
          hh_app_updates?: boolean
          hh_tips?: boolean
          id?: string
          listings_new?: boolean
          listings_new_categories?: string[] | null
          listings_updates?: boolean
          listings_updates_categories?: string[] | null
          push_enabled?: boolean
          specials_ending?: boolean
          specials_new?: boolean
          specials_new_categories?: string[] | null
          specials_updates?: boolean
          specials_updates_scope?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          community_activity?: boolean
          community_follow_requests?: boolean
          community_followers?: boolean
          events_new?: boolean
          events_new_categories?: string[] | null
          events_reminders?: boolean
          events_updates?: boolean
          events_updates_scope?: string
          hh_app_updates?: boolean
          hh_tips?: boolean
          id?: string
          listings_new?: boolean
          listings_new_categories?: string[] | null
          listings_updates?: boolean
          listings_updates_categories?: string[] | null
          push_enabled?: boolean
          specials_ending?: boolean
          specials_new?: boolean
          specials_new_categories?: string[] | null
          specials_updates?: boolean
          specials_updates_scope?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      occasions: {
        Row: {
          auto_activate_on_image: boolean
          booking_deadline: string | null
          booking_link_labels: string[]
          booking_link_types: string[]
          booking_links: string[]
          booking_required: boolean
          business_names: string[]
          contact_email: string | null
          contact_phone: string | null
          contact_whatsapp: string | null
          created_at: string
          date: string | null
          description: string | null
          detail_image_url: string | null
          dietary_options: string[]
          email_label: string | null
          end_date: string | null
          end_time: string | null
          gallery_images: string[]
          google_maps_link: string | null
          homepage_image_url: string | null
          id: string
          image_url: string | null
          included: string[]
          is_active: boolean
          is_featured: boolean
          linked_listing: string | null
          linked_listing_id: string | null
          location: string | null
          menu_link: string | null
          menu_link_label: string | null
          menu_text: string | null
          notes: string[]
          occasion: string | null
          phone_label: string | null
          poster_image_url: string | null
          price: string | null
          price_child: string | null
          price_notes: string[]
          saved_image_url: string | null
          search_image_url: string | null
          show_from: string | null
          show_until: string | null
          social_media_label: string | null
          social_media_link: string | null
          start_date: string | null
          start_time: string | null
          tags: string[]
          time_slot_labels: string[]
          time_slots: string[]
          title: string
          updated_at: string
          whatsapp_label: string | null
        }
        ComputedFields: never
        Insert: {
          auto_activate_on_image?: boolean
          booking_deadline?: string | null
          booking_link_labels?: string[]
          booking_link_types?: string[]
          booking_links?: string[]
          booking_required?: boolean
          business_names?: string[]
          contact_email?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          date?: string | null
          description?: string | null
          detail_image_url?: string | null
          dietary_options?: string[]
          email_label?: string | null
          end_date?: string | null
          end_time?: string | null
          gallery_images?: string[]
          google_maps_link?: string | null
          homepage_image_url?: string | null
          id?: string
          image_url?: string | null
          included?: string[]
          is_active?: boolean
          is_featured?: boolean
          linked_listing?: string | null
          linked_listing_id?: string | null
          location?: string | null
          menu_link?: string | null
          menu_link_label?: string | null
          menu_text?: string | null
          notes?: string[]
          occasion?: string | null
          phone_label?: string | null
          poster_image_url?: string | null
          price?: string | null
          price_child?: string | null
          price_notes?: string[]
          saved_image_url?: string | null
          search_image_url?: string | null
          show_from?: string | null
          show_until?: string | null
          social_media_label?: string | null
          social_media_link?: string | null
          start_date?: string | null
          start_time?: string | null
          tags?: string[]
          time_slot_labels?: string[]
          time_slots?: string[]
          title: string
          updated_at?: string
          whatsapp_label?: string | null
        }
        Update: {
          auto_activate_on_image?: boolean
          booking_deadline?: string | null
          booking_link_labels?: string[]
          booking_link_types?: string[]
          booking_links?: string[]
          booking_required?: boolean
          business_names?: string[]
          contact_email?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          date?: string | null
          description?: string | null
          detail_image_url?: string | null
          dietary_options?: string[]
          email_label?: string | null
          end_date?: string | null
          end_time?: string | null
          gallery_images?: string[]
          google_maps_link?: string | null
          homepage_image_url?: string | null
          id?: string
          image_url?: string | null
          included?: string[]
          is_active?: boolean
          is_featured?: boolean
          linked_listing?: string | null
          linked_listing_id?: string | null
          location?: string | null
          menu_link?: string | null
          menu_link_label?: string | null
          menu_text?: string | null
          notes?: string[]
          occasion?: string | null
          phone_label?: string | null
          poster_image_url?: string | null
          price?: string | null
          price_child?: string | null
          price_notes?: string[]
          saved_image_url?: string | null
          search_image_url?: string | null
          show_from?: string | null
          show_until?: string | null
          social_media_label?: string | null
          social_media_link?: string | null
          start_date?: string | null
          start_time?: string | null
          tags?: string[]
          time_slot_labels?: string[]
          time_slots?: string[]
          title?: string
          updated_at?: string
          whatsapp_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "occasions_linked_listing_id_fkey"
            columns: ["linked_listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      occasions_pending: {
        Row: {
          admin_note: string | null
          billing: string | null
          billing_month: string | null
          created_at: string
          created_item_id: string | null
          feature_requested: boolean
          id: string
          listing_id: string
          occasion_id: string | null
          owner_id: string
          payload: NonNullable<Json>
          payment_status: string | null
          poster_path: string | null
          resolved_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          billing?: string | null
          billing_month?: string | null
          created_at?: string
          created_item_id?: string | null
          feature_requested?: boolean
          id?: string
          listing_id: string
          occasion_id?: string | null
          owner_id: string
          payload?: NonNullable<Json>
          payment_status?: string | null
          poster_path?: string | null
          resolved_at?: string | null
          status?: string
        }
        Update: {
          admin_note?: string | null
          billing?: string | null
          billing_month?: string | null
          created_at?: string
          created_item_id?: string | null
          feature_requested?: boolean
          id?: string
          listing_id?: string
          occasion_id?: string | null
          owner_id?: string
          payload?: NonNullable<Json>
          payment_status?: string | null
          poster_path?: string | null
          resolved_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "occasions_pending_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occasions_pending_occasion_id_fkey"
            columns: ["occasion_id"]
            isOneToOne: false
            referencedRelation: "occasions"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          access_code: string | null
          amount_cents: number
          authorization_url: string | null
          cooling_off_waived_at: string | null
          created_at: string
          currency: string
          description: string
          failure_reason: string | null
          id: string
          item_id: string | null
          item_kind: string | null
          kind: string
          listing_id: string | null
          owner_id: string
          paid_at: string | null
          paystack_transaction_id: number | null
          period_end: string | null
          period_start: string | null
          receipt_sent_at: string | null
          reference: string
          refund_pending_cents: number
          refunded_cents: number
          status: string
          subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_code?: string | null
          amount_cents: number
          authorization_url?: string | null
          cooling_off_waived_at?: string | null
          created_at?: string
          currency?: string
          description: string
          failure_reason?: string | null
          id?: string
          item_id?: string | null
          item_kind?: string | null
          kind: string
          listing_id?: string | null
          owner_id: string
          paid_at?: string | null
          paystack_transaction_id?: number | null
          period_end?: string | null
          period_start?: string | null
          receipt_sent_at?: string | null
          reference: string
          refund_pending_cents?: number
          refunded_cents?: number
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          access_code?: string | null
          amount_cents?: number
          authorization_url?: string | null
          cooling_off_waived_at?: string | null
          created_at?: string
          currency?: string
          description?: string
          failure_reason?: string | null
          id?: string
          item_id?: string | null
          item_kind?: string | null
          kind?: string
          listing_id?: string | null
          owner_id?: string
          paid_at?: string | null
          paystack_transaction_id?: number | null
          period_end?: string | null
          period_start?: string | null
          receipt_sent_at?: string | null
          reference?: string
          refund_pending_cents?: number
          refunded_cents?: number
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "business_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          activity_private: boolean
          avatar_url: string | null
          created_at: string
          display_name: string | null
          email: string | null
          first_name: string | null
          id: string
          is_private: boolean
          location: string | null
          moderation_reason: string | null
          moderation_status: string
          phone: string | null
          surname: string | null
          suspended_until: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          activity_private?: boolean
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id: string
          is_private?: boolean
          location?: string | null
          moderation_reason?: string | null
          moderation_status?: string
          phone?: string | null
          surname?: string | null
          suspended_until?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          activity_private?: boolean
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          is_private?: boolean
          location?: string | null
          moderation_reason?: string | null
          moderation_status?: string
          phone?: string | null
          surname?: string | null
          suspended_until?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      push_devices: {
        Row: {
          created_at: string
          id: string
          last_seen: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen?: string
          platform?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          listing_id: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          listing_id: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          listing_id?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      site_content: {
        Row: {
          content: NonNullable<Json>
          id: string
          section: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          id?: string
          section: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          id?: string
          section?: string
          updated_at?: string
        }
        Relationships: []
      }
      specials: {
        Row: {
          additional_email_labels: string[]
          additional_emails: string[]
          additional_phone_labels: string[]
          additional_phones: string[]
          additional_whatsapp_labels: string[]
          additional_whatsapps: string[]
          auto_activate_on_image: boolean
          badge_override: string | null
          booking_link: string | null
          booking_link_label: string | null
          booking_link_type: string | null
          booking_required: boolean
          business_id: string | null
          business_name: string
          card_deal_text: string | null
          card_footer_text: string | null
          contact_email: string | null
          contact_phone: string | null
          contact_whatsapp: string | null
          created_at: string
          day_of_week: string[] | null
          deactivated_at: string | null
          deal_type: string | null
          description: string | null
          detail_image_url: string | null
          discount_type: string | null
          discount_value: number | null
          email_label: string | null
          featured_image_url: string | null
          freebie_text: string | null
          gallery_images: string[]
          homepage_image_url: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_done: boolean
          is_featured: boolean
          original_price: string | null
          phone_label: string | null
          price: string | null
          price_label: string | null
          promo_code: string | null
          redemption_note: string | null
          saved_image_url: string | null
          savings: string | null
          search_image_url: string | null
          social_media_label: string | null
          social_media_link: string | null
          sort_position: number | null
          special_link: string | null
          special_link_label: string | null
          special_type: string | null
          sub_tag_1: string | null
          sub_tag_2: string | null
          tag: string | null
          tags: string[]
          terms: string | null
          title: string
          title_override: string | null
          updated_at: string
          valid_from: string | null
          valid_until: string | null
          whatsapp_label: string | null
          whos_it_for: string[] | null
        }
        ComputedFields: never
        Insert: {
          additional_email_labels?: string[]
          additional_emails?: string[]
          additional_phone_labels?: string[]
          additional_phones?: string[]
          additional_whatsapp_labels?: string[]
          additional_whatsapps?: string[]
          auto_activate_on_image?: boolean
          badge_override?: string | null
          booking_link?: string | null
          booking_link_label?: string | null
          booking_link_type?: string | null
          booking_required?: boolean
          business_id?: string | null
          business_name: string
          card_deal_text?: string | null
          card_footer_text?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          day_of_week?: string[] | null
          deactivated_at?: string | null
          deal_type?: string | null
          description?: string | null
          detail_image_url?: string | null
          discount_type?: string | null
          discount_value?: number | null
          email_label?: string | null
          featured_image_url?: string | null
          freebie_text?: string | null
          gallery_images?: string[]
          homepage_image_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_done?: boolean
          is_featured?: boolean
          original_price?: string | null
          phone_label?: string | null
          price?: string | null
          price_label?: string | null
          promo_code?: string | null
          redemption_note?: string | null
          saved_image_url?: string | null
          savings?: string | null
          search_image_url?: string | null
          social_media_label?: string | null
          social_media_link?: string | null
          sort_position?: number | null
          special_link?: string | null
          special_link_label?: string | null
          special_type?: string | null
          sub_tag_1?: string | null
          sub_tag_2?: string | null
          tag?: string | null
          tags?: string[]
          terms?: string | null
          title: string
          title_override?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
          whatsapp_label?: string | null
          whos_it_for?: string[] | null
        }
        Update: {
          additional_email_labels?: string[]
          additional_emails?: string[]
          additional_phone_labels?: string[]
          additional_phones?: string[]
          additional_whatsapp_labels?: string[]
          additional_whatsapps?: string[]
          auto_activate_on_image?: boolean
          badge_override?: string | null
          booking_link?: string | null
          booking_link_label?: string | null
          booking_link_type?: string | null
          booking_required?: boolean
          business_id?: string | null
          business_name?: string
          card_deal_text?: string | null
          card_footer_text?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          day_of_week?: string[] | null
          deactivated_at?: string | null
          deal_type?: string | null
          description?: string | null
          detail_image_url?: string | null
          discount_type?: string | null
          discount_value?: number | null
          email_label?: string | null
          featured_image_url?: string | null
          freebie_text?: string | null
          gallery_images?: string[]
          homepage_image_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_done?: boolean
          is_featured?: boolean
          original_price?: string | null
          phone_label?: string | null
          price?: string | null
          price_label?: string | null
          promo_code?: string | null
          redemption_note?: string | null
          saved_image_url?: string | null
          savings?: string | null
          search_image_url?: string | null
          social_media_label?: string | null
          social_media_link?: string | null
          sort_position?: number | null
          special_link?: string | null
          special_link_label?: string | null
          special_type?: string | null
          sub_tag_1?: string | null
          sub_tag_2?: string | null
          tag?: string | null
          tags?: string[]
          terms?: string | null
          title?: string
          title_override?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
          whatsapp_label?: string | null
          whos_it_for?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "specials_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      specials_pending: {
        Row: {
          admin_note: string | null
          billing: string | null
          billing_month: string | null
          created_at: string
          created_item_id: string | null
          feature_requested: boolean
          id: string
          listing_id: string | null
          owner_id: string
          payload: NonNullable<Json>
          payment_status: string | null
          poster_path: string | null
          resolved_at: string | null
          special_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          billing?: string | null
          billing_month?: string | null
          created_at?: string
          created_item_id?: string | null
          feature_requested?: boolean
          id?: string
          listing_id?: string | null
          owner_id: string
          payload?: NonNullable<Json>
          payment_status?: string | null
          poster_path?: string | null
          resolved_at?: string | null
          special_id?: string | null
          status?: string
        }
        Update: {
          admin_note?: string | null
          billing?: string | null
          billing_month?: string | null
          created_at?: string
          created_item_id?: string | null
          feature_requested?: boolean
          id?: string
          listing_id?: string | null
          owner_id?: string
          payload?: NonNullable<Json>
          payment_status?: string | null
          poster_path?: string | null
          resolved_at?: string | null
          special_id?: string | null
          status?: string
        }
        Relationships: []
      }
      sub_subcategories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          sort_order: number
          subcategory_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          subcategory_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          subcategory_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      subcategories: {
        Row: {
          category_id: string
          created_at: string
          description: string | null
          id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_block_cooldowns: {
        Row: {
          blocked_id: string
          blocker_id: string
          unblocked_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          unblocked_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          unblocked_at?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      user_reports: {
        Row: {
          action_taken: string
          admin_note: string | null
          created_at: string
          detail: string
          id: string
          is_read: boolean
          reason: string
          reported_user_id: string
          reporter_email: string | null
          reporter_name: string | null
          reporter_user_id: string | null
          resolved_at: string | null
          severity: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string
          admin_note?: string | null
          created_at?: string
          detail: string
          id?: string
          is_read?: boolean
          reason: string
          reported_user_id: string
          reporter_email?: string | null
          reporter_name?: string | null
          reporter_user_id?: string | null
          resolved_at?: string | null
          severity?: string | null
          status?: string
        }
        Update: {
          action_taken?: string
          admin_note?: string | null
          created_at?: string
          detail?: string
          id?: string
          is_read?: boolean
          reason?: string
          reported_user_id?: string
          reporter_email?: string | null
          reporter_name?: string | null
          reporter_user_id?: string | null
          resolved_at?: string | null
          severity?: string | null
          status?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_exists_for_email: { Args: { _email: string }; Returns: boolean }
      active_paid_features: {
        Args: { _category?: string; _placement: string }
        Returns: {
          item_id: string
          item_type: string
        }[]
      }
      add_claim_proof_file: {
        Args: { _claim_id: string; _path: string }
        Returns: undefined
      }
      admin_resolve_feature_request: {
        Args: { _approve: boolean; _id: string; _note: string }
        Returns: undefined
      }
      admin_resolve_portal_post: {
        Args: { _action: string; _id: string; _kind: string; _note: string }
        Returns: string
      }
      admin_set_subscription_status: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      apply_moderation_action: {
        Args: {
          _action: string
          _admin_note?: string
          _duration_days?: number
          _notify_reporter_message?: string
          _report_id: string
          _severity?: string
          _target_user_id?: string
        }
        Returns: undefined
      }
      apply_signup_metadata: {
        Args: { _metadata: Json; _user_id: string }
        Returns: undefined
      }
      approve_listing_claim: {
        Args: { _admin_note: string; _claim_id: string }
        Returns: undefined
      }
      approve_listing_edit: {
        Args: { _admin_note: string; _edit_id: string }
        Returns: undefined
      }
      assert_account_active: { Args: { _user_id: string }; Returns: undefined }
      auth_user_for_email: {
        Args: { _email: string }
        Returns: {
          is_confirmed: boolean
          user_id: string
        }[]
      }
      block_cooldown_days: { Args: Record<PropertyKey, never>; Returns: number }
      business_access_allowed: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      business_can_manage: { Args: { _listing_id: string }; Returns: boolean }
      business_features_enabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      cancel_feature_request: { Args: { _id: string }; Returns: number }
      claim_apns_token: {
        Args: { _candidate: string; _key_id: string; _max_age_seconds?: number }
        Returns: string
      }
      claim_business_owner_role: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      claimed_listing_ids: {
        Args: Record<PropertyKey, never>
        Returns: {
          listing_id: string
        }[]
      }
      clear_expired_suspensions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      deactivate_expired_occasions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      dispatch_pending_pushes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      event_notification_tags: {
        Args: { raw_tag: string; sub_tag_1?: string; sub_tag_2?: string }
        Returns: string[]
      }
      event_price_text: {
        Args: { p_amount: number; p_currency: string; p_prefix: string }
        Returns: string
      }
      expire_feature_requests: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      feature_availability: {
        Args: {
          _category: string
          _item: string
          _listing: string
          _placement: string
          _type: string
          _weeks_ahead?: number
        }
        Returns: {
          after_end: boolean
          booked: number
          free: number
          week_start: string
        }[]
      }
      feature_booked: {
        Args: {
          _category: string
          _exclude?: string
          _placement: string
          _week: string
        }
        Returns: number
      }
      feature_capacity: { Args: Record<PropertyKey, never>; Returns: number }
      feature_item_end: {
        Args: { _item: string; _listing: string; _type: string }
        Returns: string
      }
      feature_today: { Args: Record<PropertyKey, never>; Returns: string }
      get_been_here_count: { Args: { _listing_id: string }; Returns: number }
      get_block_cooldown: {
        Args: { _blocked_id: string }
        Returns: {
          available_at: string
          is_active: boolean
          unblocked_at: string
        }[]
      }
      get_follow_counts: {
        Args: { _user_id: string }
        Returns: {
          followers: number
          following: number
        }[]
      }
      get_followers: {
        Args: { _user_id: string }
        Returns: {
          activity_private: boolean
          avatar_url: string
          display_name: string
          id: string
          location: string
          username: string
        }[]
      }
      get_following: {
        Args: { _user_id: string }
        Returns: {
          activity_private: boolean
          avatar_url: string
          display_name: string
          id: string
          location: string
          username: string
        }[]
      }
      get_listing_favourite_count: {
        Args: { _listing_id: string }
        Returns: number
      }
      get_managed_listing: {
        Args: { _listing_id: string }
        Returns: {
          action_email_index: number
          action_phone_index: number
          action_website_index: number
          action_whatsapp_index: number
          additional_email_labels: string[]
          additional_emails: string[]
          additional_hours: Json | null
          additional_phone_labels: string[]
          additional_phones: string[]
          additional_website_labels: string[]
          additional_websites: string[]
          additional_whatsapp_labels: string[]
          additional_whatsapps: string[]
          after_hours_available: boolean | null
          air_conditioned: boolean | null
          airport_shuttle_free: boolean | null
          amenities: string[] | null
          app_links: string[]
          app_name: string | null
          appointment_policy: string | null
          auto_activate_on_image: boolean
          avg_price_per_couple_per_night: string | null
          avg_price_per_person_per_night: string | null
          breakfast_included: boolean | null
          business_owner_id: string | null
          business_started_year: number | null
          callout_fee: boolean | null
          card_image_url: string | null
          card_primary_subcategory: string | null
          category_id: string | null
          category_page_location: string | null
          cause: string | null
          child_friendly: boolean | null
          click_and_collect: boolean | null
          consultation_options: string[] | null
          contact_email_labels: string[]
          contact_emails: string[]
          created_at: string
          cuisine: string[] | null
          curio_or_gifts: boolean | null
          custom_text_1: string | null
          custom_text_2: string | null
          custom_text_3: string | null
          custom_title_1: string | null
          custom_title_2: string | null
          custom_title_3: string | null
          delivery_available: boolean | null
          description: string | null
          detail_image_url: string | null
          details_display_mode: NonNullable<Json>
          drive_through: boolean | null
          email: string | null
          email_label: string | null
          emergency_24hr: boolean | null
          event_types: string[]
          exclusive_use: boolean | null
          facebook: string | null
          first_live_at: string | null
          foods: string[]
          gallery_images: string[] | null
          good_for_kids: boolean | null
          good_to_know: string[] | null
          google_maps_link: string | null
          google_match_confidence: number | null
          google_place_id: string | null
          google_place_name: string | null
          google_rating: number | null
          google_reviews_count: number | null
          google_reviews_url: string | null
          google_sync_status: string | null
          google_synced_at: string | null
          has_aircon: boolean | null
          has_airport_shuttle: boolean | null
          has_bar: boolean | null
          has_beers_ciders: boolean | null
          has_breakfast: boolean | null
          has_champagne: boolean | null
          has_cocktails: boolean | null
          has_coffee: boolean | null
          has_craft_beer: boolean | null
          has_fitness_centre: boolean | null
          has_free_parking: boolean | null
          has_free_wifi: boolean | null
          has_iced_coffee: boolean | null
          has_laundry: boolean | null
          has_milkshakes: boolean | null
          has_mocktails: boolean | null
          has_restaurant: boolean | null
          has_room_service: boolean | null
          has_secure_parking: boolean | null
          has_smoothies: boolean | null
          has_spa: boolean | null
          has_swimming_pool: boolean | null
          has_toilet: boolean | null
          has_wifi: boolean | null
          has_wifi_accom: boolean | null
          has_wine_list: boolean | null
          high_chairs: boolean | null
          homepage_image_url: string | null
          id: string
          image_url: string | null
          impact: string | null
          instagram: string | null
          is_active: boolean
          is_featured: boolean
          is_franchise: boolean | null
          kids_menu: boolean | null
          kids_playground: boolean | null
          km_from_town: string | null
          latitude: number | null
          local_products: boolean | null
          location: string | null
          long_description: string | null
          longitude: number | null
          meal: string[] | null
          medical_aid: string[] | null
          menu_labels: string[]
          menus: string[]
          min_nights: number | null
          nappy_changing_station: boolean | null
          opening_hours: Json | null
          opening_hours_label: string | null
          order_online: boolean | null
          other_socials: string[]
          other_socials_labels: string[]
          parking_available: boolean | null
          patients: string[] | null
          payment_methods: string[] | null
          pets_allowed: boolean | null
          phone: string | null
          phone_label: string | null
          plant_types: string[] | null
          practitioners: string | null
          price_level: number | null
          price_range: string | null
          primary_product_categories: string[]
          product_categories: string[] | null
          property_type: string | null
          public_holiday_hours: string | null
          refresh_priority: string
          rooms_count: number | null
          saved_image_url: string | null
          search_image_url: string | null
          seating: string[] | null
          self_catering: string | null
          service_type: string[] | null
          services: string[] | null
          services_offered: string[] | null
          "shop_in-store": boolean | null
          shop_type: string | null
          show_attributes: boolean
          sleeps: number | null
          sleeps_children: number | null
          smoking_allowed: boolean | null
          special_hours_label: string | null
          special_open_hours: string | null
          specialities: string | null
          star_rating: number | null
          title: string
          title_override: string | null
          treatment_filters: string[] | null
          treatments: string[] | null
          updated_at: string
          venue_accommodation_sleeps: number | null
          venue_guest_capacity: number | null
          venue_indoor_outdoor: string | null
          venue_onsite_accommodation: boolean | null
          venue_setting_types: string[]
          venue_style_tags: string[]
          vibe: string[] | null
          visiting: string | null
          volunteering: string | null
          ways_to_give: string | null
          website: string | null
          website_label: string | null
          whatsapp: string | null
          whatsapp_cta_label: string | null
          whatsapp_label: string | null
          wheelchair_car_park: boolean | null
          wheelchair_entrance: boolean | null
          wheelchair_friendly: boolean | null
          wheelchair_seating: boolean | null
          wheelchair_toilet: boolean | null
        }[]
        SetofOptions: {
          from: "*"
          to: "listings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_profiles: {
        Args: { _ids: string[] }
        Returns: {
          activity_private: boolean
          avatar_url: string
          display_name: string
          id: string
          is_private: boolean
          location: string
          username: string
        }[]
      }
      get_user_been_here: {
        Args: { _user_id: string }
        Returns: {
          created_at: string
          listing_id: string
        }[]
      }
      get_user_favourites: {
        Args: { _item_type?: string; _user_id: string }
        Returns: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }[]
      }
      get_user_moderation_summary: {
        Args: { _user_id: string }
        Returns: {
          last_action: string
          last_action_at: string
          moderation_status: string
          pending_reports: number
          recent_upheld: number
          suspended_until: string
          total_reports: number
        }[]
      }
      get_user_saved_count: { Args: { _user_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_batched_push_kind: { Args: { _kind: string }; Returns: boolean }
      is_email_available: {
        Args: { _email: string; _exclude_id?: string }
        Returns: boolean
      }
      is_phone_available: {
        Args: { _exclude_id?: string; _phone: string }
        Returns: boolean
      }
      is_username_available: {
        Args: { _exclude_id?: string; _username: string }
        Returns: boolean
      }
      listing_is_verified: { Args: { _listing: string }; Returns: boolean }
      listing_paid_up: { Args: { _listing: string }; Returns: boolean }
      mark_claim_proof_deleted: {
        Args: { _claim_id: string }
        Returns: undefined
      }
      merge_event_notification_tag: { Args: { tag: string }; Returns: string }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_feature_requests: {
        Args: { _listing: string }
        Returns: {
          admin_note: string
          category_id: string
          category_name: string
          created_at: string
          feature_end: string
          feature_start: string
          id: string
          item_id: string
          item_title: string
          item_type: string
          payment_status: string
          placement: string
          price_cents: number
          status: string
          weeks: number
        }[]
      }
      my_listing_edit_requests: {
        Args: { _listing_id: string }
        Returns: {
          admin_note: string | null
          created_at: string
          field_set: string
          id: string
          listing_id: string
          owner_id: string
          payload: NonNullable<Json>
          resolved_at: string | null
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "listing_edits_pending"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      my_managed_listings: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          is_active: boolean
          location: string
          title: string
        }[]
      }
      my_portal_posts: {
        Args: { _listing_id: string }
        Returns: {
          admin_note: string
          billing: string
          billing_month: string
          created_at: string
          id: string
          kind: string
          payload: Json
          payment_status: string
          poster_path: string
          status: string
        }[]
      }
      my_recently_ended_specials: {
        Args: Record<PropertyKey, never>
        Returns: {
          additional_email_labels: string[]
          additional_emails: string[]
          additional_phone_labels: string[]
          additional_phones: string[]
          additional_whatsapp_labels: string[]
          additional_whatsapps: string[]
          auto_activate_on_image: boolean
          badge_override: string | null
          booking_link: string | null
          booking_link_label: string | null
          booking_link_type: string | null
          booking_required: boolean
          business_id: string | null
          business_name: string
          card_deal_text: string | null
          card_footer_text: string | null
          contact_email: string | null
          contact_phone: string | null
          contact_whatsapp: string | null
          created_at: string
          day_of_week: string[] | null
          deactivated_at: string | null
          deal_type: string | null
          description: string | null
          detail_image_url: string | null
          discount_type: string | null
          discount_value: number | null
          email_label: string | null
          featured_image_url: string | null
          freebie_text: string | null
          gallery_images: string[]
          homepage_image_url: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_done: boolean
          is_featured: boolean
          original_price: string | null
          phone_label: string | null
          price: string | null
          price_label: string | null
          promo_code: string | null
          redemption_note: string | null
          saved_image_url: string | null
          savings: string | null
          search_image_url: string | null
          social_media_label: string | null
          social_media_link: string | null
          sort_position: number | null
          special_link: string | null
          special_link_label: string | null
          special_type: string | null
          sub_tag_1: string | null
          sub_tag_2: string | null
          tag: string | null
          tags: string[]
          terms: string | null
          title: string
          title_override: string | null
          updated_at: string
          valid_from: string | null
          valid_until: string | null
          whatsapp_label: string | null
          whos_it_for: string[] | null
        }[]
        SetofOptions: {
          from: "*"
          to: "specials"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      portal_event_date_text: {
        Args: { _e: string; _s: string }
        Returns: string
      }
      portal_month_usage: {
        Args: { _listing_id: string; _month: string }
        Returns: {
          included_used: number
          used_on_kind: string
          used_on_title: string
        }[]
      }
      portal_plan_ok: { Args: { _listing: string }; Returns: boolean }
      portal_post_validate: {
        Args: { _kind: string; _p: Json }
        Returns: undefined
      }
      portal_poster_ok: { Args: { _path: string }; Returns: boolean }
      portal_submission_quota: {
        Args: { _listing_id: string }
        Returns: {
          included_limit: number
          included_used: number
          next_billing: string
          resets_on: string
          used_on_kind: string
          used_on_title: string
        }[]
      }
      portal_valid_phone: { Args: { _v: string }; Returns: boolean }
      portal_valid_url: { Args: { _v: string }; Returns: boolean }
      purge_expired_verification_codes: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      queue_item_refund: {
        Args: { _cents?: number; _item: string }
        Returns: undefined
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      refresh_foreign_event_prices: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      register_push_device: {
        Args: { _platform: string; _token: string }
        Returns: undefined
      }
      request_event_gallery_import: {
        Args: { p_event_id: string; p_image_urls: string[]; p_mode?: string }
        Returns: number
      }
      request_gallery_import: {
        Args: { p_image_urls: string[]; p_listing_id: string; p_mode?: string }
        Returns: number
      }
      request_listing_edit: {
        Args: { _field_set: string; _listing_id: string; _payload: Json }
        Returns: string
      }
      request_special_gallery_import: {
        Args: { p_image_urls: string[]; p_mode?: string; p_special_id: string }
        Returns: number
      }
      respond_to_follow_request: {
        Args: { _accept: boolean; _request_id: string }
        Returns: undefined
      }
      restore_event_prices_from_backup: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      resubmit_portal_post: {
        Args: {
          _id: string
          _kind: string
          _payload: Json
          _poster_path: string
        }
        Returns: string
      }
      save_managed_listing: {
        Args: { _changes: Json; _listing_id: string }
        Returns: undefined
      }
      search_claimable_listings: {
        Args: { _term: string }
        Returns: {
          id: string
          is_active: boolean
          location: string
          title: string
        }[]
      }
      search_events: {
        Args: { _limit?: number; _term: string }
        Returns: {
          date: string
          detail_image_url: string
          end_date: string
          homepage_image_url: string
          hosted_by_image_url: string
          id: string
          image_url: string
          is_featured: boolean
          location: string
          poster_image_url: string
          saved_image_url: string
          search_image_url: string
          start_date: string
          title: string
          title_override: string
          total_count: number
        }[]
      }
      search_listings: {
        Args: { _category_ids?: string[]; _limit?: number; _term: string }
        Returns: {
          card_image_url: string
          category_title: string
          detail_image_url: string
          homepage_image_url: string
          id: string
          image_url: string
          is_featured: boolean
          location: string
          match_field: string
          match_group: number
          match_value: string
          saved_image_url: string
          search_image_url: string
          title: string
          title_override: string
          total_count: number
        }[]
      }
      search_public_profiles: {
        Args: { _limit?: number; _term: string }
        Returns: {
          activity_private: boolean
          avatar_url: string
          display_name: string
          id: string
          is_private: boolean
          location: string
          username: string
        }[]
      }
      search_specials: {
        Args: { _limit?: number; _term: string }
        Returns: {
          business_name: string
          detail_image_url: string
          featured_image_url: string
          homepage_image_url: string
          id: string
          image_url: string
          is_featured: boolean
          saved_image_url: string
          search_image_url: string
          title: string
          title_override: string
          total_count: number
          valid_until: string
        }[]
      }
      search_top_categories: {
        Args: { _limit?: number }
        Returns: {
          id: string
          listing_count: number
          title: string
        }[]
      }
      submit_feature_request: {
        Args: {
          _category: string
          _item: string
          _listing: string
          _placement: string
          _start: string
          _type: string
          _weeks: number
        }
        Returns: string
      }
      submit_listing_claim: { Args: { _claim_id: string }; Returns: undefined }
      submit_portal_post: {
        Args: {
          _kind: string
          _listing_id: string
          _payload: Json
          _poster_path: string
        }
        Returns: string
      }
      verified_listing_ids: { Args: { _listings: string[] }; Returns: string[] }
      verify_push_webhook_secret: {
        Args: { _secret: string }
        Returns: boolean
      }
      withdraw_feature_request: { Args: { _id: string }; Returns: undefined }
      withdraw_portal_post: {
        Args: { _id: string; _kind: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user" | "business_owner"
      follow_status: "pending" | "accepted"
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
      app_role: ["admin", "user", "business_owner"],
      follow_status: ["pending", "accepted"],
    },
  },
} as const
