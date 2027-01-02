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
      continent_countries: {
        Row: {
          continent_id: number
          country_id: number
          created_at: string | null
          id: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          continent_id: number
          country_id: number
          created_at?: string | null
          id?: number
          updated_at?: string | null
        }
        Update: {
          continent_id?: number
          country_id?: number
          created_at?: string | null
          id?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "continent_countries_continent_id_fkey"
            columns: ["continent_id"]
            isOneToOne: false
            referencedRelation: "continents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "continent_countries_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      continents: {
        Row: {
          code: string | null
          created_at: string | null
          deleted_at: string | null
          id: number
          image: string | null
          name_ar: string
          name_en: string | null
          show_as_continent: boolean
          sort: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          deleted_at?: string | null
          id?: number
          image?: string | null
          name_ar: string
          name_en?: string | null
          show_as_continent?: boolean
          sort?: number
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          deleted_at?: string | null
          id?: number
          image?: string | null
          name_ar?: string
          name_en?: string | null
          show_as_continent?: boolean
          sort?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      countries: {
        Row: {
          about_ar: string | null
          about_en: string | null
          animated_flag: string | null
          banknote_website_url: string | null
          Banknote_website_url: string | null
          capital_ar: string | null
          capital_en: string | null
          code: string
          created_at: string | null
          currency_breaks_ar: string | null
          currency_breaks_en: string | null
          currency_code: string | null
          currency_icon: string | null
          currency_name_ar: string | null
          currency_name_en: string | null
          deleted_at: string | null
          emblem: string | null
          flag_image: string | null
          government_website_url: string | null
          id: number
          map_image: string | null
          name_ar: string
          name_en: string | null
          national_anthem_audio: string | null
          national_day: string | null
          official_government_website_url: string | null
          political_name_ar: string | null
          political_name_en: string | null
          search_sort_name_ar: string | null
          search_sort_name_en: string | null
          shipping_status: number
          show_in_user_view: boolean
          status: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          about_ar?: string | null
          about_en?: string | null
          animated_flag?: string | null
          banknote_website_url?: string | null
          Banknote_website_url?: string | null
          capital_ar?: string | null
          capital_en?: string | null
          code: string
          created_at?: string | null
          currency_breaks_ar?: string | null
          currency_breaks_en?: string | null
          currency_code?: string | null
          currency_icon?: string | null
          currency_name_ar?: string | null
          currency_name_en?: string | null
          deleted_at?: string | null
          emblem?: string | null
          flag_image?: string | null
          government_website_url?: string | null
          id?: number
          map_image?: string | null
          name_ar: string
          name_en?: string | null
          national_anthem_audio?: string | null
          national_day?: string | null
          official_government_website_url?: string | null
          political_name_ar?: string | null
          political_name_en?: string | null
          search_sort_name_ar?: string | null
          search_sort_name_en?: string | null
          shipping_status?: number
          show_in_user_view?: boolean
          status?: number
          updated_at?: string | null
        }
        Update: {
          about_ar?: string | null
          about_en?: string | null
          animated_flag?: string | null
          banknote_website_url?: string | null
          Banknote_website_url?: string | null
          capital_ar?: string | null
          capital_en?: string | null
          code?: string
          created_at?: string | null
          currency_breaks_ar?: string | null
          currency_breaks_en?: string | null
          currency_code?: string | null
          currency_icon?: string | null
          currency_name_ar?: string | null
          currency_name_en?: string | null
          deleted_at?: string | null
          emblem?: string | null
          flag_image?: string | null
          government_website_url?: string | null
          id?: number
          map_image?: string | null
          name_ar?: string
          name_en?: string | null
          national_anthem_audio?: string | null
          national_day?: string | null
          official_government_website_url?: string | null
          political_name_ar?: string | null
          political_name_en?: string | null
          search_sort_name_ar?: string | null
          search_sort_name_en?: string | null
          shipping_status?: number
          show_in_user_view?: boolean
          status?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      coupon_members: {
        Row: {
          coupon_id: number
          member_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: number
          member_id: string
        }
        Update: {
          coupon_id?: number
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_members_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_members_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          discount_type: string
          expires_on: string | null
          for_all: boolean
          id: number
          note: string
          starts_on: string | null
          usage_rule: string
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          discount_type: string
          expires_on?: string | null
          for_all?: boolean
          id?: never
          note?: string
          starts_on?: string | null
          usage_rule?: string
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          discount_type?: string
          expires_on?: string | null
          for_all?: boolean
          id?: never
          note?: string
          starts_on?: string | null
          usage_rule?: string
          value?: number
        }
        Relationships: []
      }
      login_failures: {
        Row: {
          attempts: number
          first_at: string
          id: number
          identifier: string
          last_at: string
          member_id: string | null
          method: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          first_at?: string
          id?: never
          identifier: string
          last_at?: string
          member_id?: string | null
          method: string
          reason: string
        }
        Update: {
          attempts?: number
          first_at?: string
          id?: never
          identifier?: string
          last_at?: string
          member_id?: string | null
          method?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "login_failures_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_album_items: {
        Row: {
          condition: string
          created_at: string
          member_id: string
          note: string
          note_id: number
          quantity: number
        }
        ComputedFields: never
        Insert: {
          condition?: string
          created_at?: string
          member_id: string
          note?: string
          note_id: number
          quantity?: number
        }
        Update: {
          condition?: string
          created_at?: string
          member_id?: string
          note?: string
          note_id?: number
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "member_album_items_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_album_items_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "qurtapedias"
            referencedColumns: ["id"]
          },
        ]
      }
      member_events: {
        Row: {
          created_at: string
          emailed_at: string | null
          from_level: number | null
          id: number
          kind: string
          member_id: string
          to_level: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emailed_at?: string | null
          from_level?: number | null
          id?: never
          kind: string
          member_id: string
          to_level?: number | null
        }
        Update: {
          created_at?: string
          emailed_at?: string | null
          from_level?: number | null
          id?: never
          kind?: string
          member_id?: string
          to_level?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "member_events_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_ledger: {
        Row: {
          account: string
          amount: number
          created_at: string
          created_by: string | null
          id: number
          kind: string
          member_id: string
          note: string
          order_id: number | null
        }
        ComputedFields: never
        Insert: {
          account: string
          amount: number
          created_at?: string
          created_by?: string | null
          id?: never
          kind: string
          member_id: string
          note?: string
          order_id?: number | null
        }
        Update: {
          account?: string
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: never
          kind?: string
          member_id?: string
          note?: string
          order_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "member_ledger_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_ledger_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "member_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      member_orders: {
        Row: {
          cancel_reason: string
          cancelled_at: string | null
          confirmed_at: string | null
          coupon_code: string
          coupon_discount: number
          coupon_id: number | null
          created_at: string
          id: number
          items: NonNullable<Json>
          member_id: string
          net_due: number
          points_used: number
          status: string
          subtotal: number
          wallet_used: number
        }
        ComputedFields: never
        Insert: {
          cancel_reason?: string
          cancelled_at?: string | null
          confirmed_at?: string | null
          coupon_code?: string
          coupon_discount?: number
          coupon_id?: number | null
          created_at?: string
          id?: never
          items?: NonNullable<Json>
          member_id: string
          net_due: number
          points_used?: number
          status?: string
          subtotal: number
          wallet_used?: number
        }
        Update: {
          cancel_reason?: string
          cancelled_at?: string | null
          confirmed_at?: string | null
          coupon_code?: string
          coupon_discount?: number
          coupon_id?: number | null
          created_at?: string
          id?: never
          items?: NonNullable<Json>
          member_id?: string
          net_due?: number
          points_used?: number
          status?: string
          subtotal?: number
          wallet_used?: number
        }
        Relationships: [
          {
            foreignKeyName: "member_orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_orders_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_purchases: {
        Row: {
          amount: number
          id: number
          item_id: number
          label: string
          member_id: string
          points: number
          points_rate: number
          section: string
          sold_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: never
          item_id: number
          label?: string
          member_id: string
          points?: number
          points_rate?: number
          section: string
          sold_at?: string
        }
        Update: {
          amount?: number
          id?: never
          item_id?: number
          label?: string
          member_id?: string
          points?: number
          points_rate?: number
          section?: string
          sold_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_purchases_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_purchases_section_fkey"
            columns: ["section"]
            isOneToOne: false
            referencedRelation: "reward_sections"
            referencedColumns: ["key"]
          },
        ]
      }
      membership_tiers: {
        Row: {
          code: string
          color: string
          free_listings: number
          level: number
          listing_fee_percent: number
          name_ar: string
          name_en: string
          points_min_order: number
          points_rate_later: number
          points_rate_year1: number
          points_rate_year2: number
          spend_threshold: number | null
          updated_at: string
          years_with_purchases: number | null
          years_without_purchases: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          color: string
          free_listings?: number
          level: number
          listing_fee_percent?: number
          name_ar: string
          name_en: string
          points_min_order?: number
          points_rate_later?: number
          points_rate_year1?: number
          points_rate_year2?: number
          spend_threshold?: number | null
          updated_at?: string
          years_with_purchases?: number | null
          years_without_purchases?: number | null
        }
        Update: {
          code?: string
          color?: string
          free_listings?: number
          level?: number
          listing_fee_percent?: number
          name_ar?: string
          name_en?: string
          points_min_order?: number
          points_rate_later?: number
          points_rate_year1?: number
          points_rate_year2?: number
          spend_threshold?: number | null
          updated_at?: string
          years_with_purchases?: number | null
          years_without_purchases?: number | null
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved_at: string | null
          archived_at: string | null
          disabled_at: string | null
          email: string
          full_name: string
          id: string
          inactivity_checked_from: string
          interests: string
          joined_at: string
          last_activity_at: string
          last_warning_sent_at: string | null
          member_no: string
          phone: string
          preferred_language: string
          tier_level: number
          tier_upgraded_at: string
          warnings_sent: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          archived_at?: string | null
          disabled_at?: string | null
          email?: string
          full_name?: string
          id: string
          inactivity_checked_from?: string
          interests?: string
          joined_at?: string
          last_activity_at?: string
          last_warning_sent_at?: string | null
          member_no: string
          phone?: string
          preferred_language?: string
          tier_level?: number
          tier_upgraded_at?: string
          warnings_sent?: number
        }
        Update: {
          approved_at?: string | null
          archived_at?: string | null
          disabled_at?: string | null
          email?: string
          full_name?: string
          id?: string
          inactivity_checked_from?: string
          interests?: string
          joined_at?: string
          last_activity_at?: string
          last_warning_sent_at?: string | null
          member_no?: string
          phone?: string
          preferred_language?: string
          tier_level?: number
          tier_upgraded_at?: string
          warnings_sent?: number
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tier_level_fkey"
            columns: ["tier_level"]
            isOneToOne: false
            referencedRelation: "membership_tiers"
            referencedColumns: ["level"]
          },
        ]
      }
      qurta_lot_items: {
        Row: {
          item_id: number
          lot_id: number
          position: number
          units: number
        }
        ComputedFields: never
        Insert: {
          item_id: number
          lot_id: number
          position?: number
          units?: number
        }
        Update: {
          item_id?: number
          lot_id?: number
          position?: number
          units?: number
        }
        Relationships: [
          {
            foreignKeyName: "qurta_lot_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "souq_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qurta_lot_items_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "qurta_lot_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qurta_lot_items_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "qurta_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      qurta_lot_sales: {
        Row: {
          buyer_member_no: string
          cancelled_at: string | null
          created_at: string
          id: number
          items: NonNullable<Json>
          lot_id: number
          quantity: number
          total: number
        }
        ComputedFields: never
        Insert: {
          buyer_member_no?: string
          cancelled_at?: string | null
          created_at?: string
          id?: number
          items?: NonNullable<Json>
          lot_id: number
          quantity?: number
          total?: number
        }
        Update: {
          buyer_member_no?: string
          cancelled_at?: string | null
          created_at?: string
          id?: number
          items?: NonNullable<Json>
          lot_id?: number
          quantity?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "qurta_lot_sales_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "qurta_lot_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qurta_lot_sales_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "qurta_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      qurta_lots: {
        Row: {
          created_at: string
          deleted_at: string | null
          discount_percent: number
          id: number
          name_ar: string
          name_en: string
          published: boolean
          sort_code: string
          sort_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          discount_percent?: number
          id?: number
          name_ar?: string
          name_en?: string
          published?: boolean
          sort_code?: string
          sort_key?: never
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          discount_percent?: number
          id?: number
          name_ar?: string
          name_en?: string
          published?: boolean
          sort_code?: string
          sort_key?: never
          updated_at?: string
        }
        Relationships: []
      }
      qurtapedia_ratings: {
        Row: {
          created_at: string
          device_id: string
          id: string
          member_id: string | null
          note_id: number
          stars: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          id?: string
          member_id?: string | null
          note_id: number
          stars: number
        }
        Update: {
          created_at?: string
          device_id?: string
          id?: string
          member_id?: string | null
          note_id?: number
          stars?: number
        }
        Relationships: [
          {
            foreignKeyName: "qurtapedia_ratings_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qurtapedia_ratings_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "qurtapedias"
            referencedColumns: ["id"]
          },
        ]
      }
      qurtapedias: {
        Row: {
          added_by: string
          additional_images: NonNullable<Json>
          back_face: string | null
          back_info_ar: string | null
          back_info_en: string | null
          country_code: string
          country_code_ext: string | null
          country_id: number
          created_at: string
          date_released: string | null
          date_released_text: string | null
          deleted_at: string | null
          denomination: string
          description_ar: string | null
          description_en: string | null
          dimensions: string | null
          featured: boolean
          front_face: string | null
          front_info_ar: string | null
          front_info_en: string | null
          id: number
          issue_type: string | null
          material_ar: string | null
          material_en: string | null
          meta_description: string | null
          meta_img: string | null
          meta_title: string | null
          name_ar: string | null
          name_en: string | null
          pdf_specification: string | null
          pick_id: string
          printer: string | null
          printer_en: string | null
          published: boolean
          q_id: string
          signatures_ar: string | null
          signatures_en: string | null
          slug: string
          tags: string
          unit_ar: string | null
          unit_en: string | null
          updated_at: string
          user_id: string
          video_link: string | null
          video_provider: string | null
          watermark_ar: string | null
          watermark_en: string | null
          year_released: number
        }
        ComputedFields: never
        Insert: {
          added_by?: string
          additional_images?: NonNullable<Json>
          back_face?: string | null
          back_info_ar?: string | null
          back_info_en?: string | null
          country_code: string
          country_code_ext?: string | null
          country_id: number
          created_at?: string
          date_released?: string | null
          date_released_text?: string | null
          deleted_at?: string | null
          denomination: string
          description_ar?: string | null
          description_en?: string | null
          dimensions?: string | null
          featured?: boolean
          front_face?: string | null
          front_info_ar?: string | null
          front_info_en?: string | null
          id?: number
          issue_type?: string | null
          material_ar?: string | null
          material_en?: string | null
          meta_description?: string | null
          meta_img?: string | null
          meta_title?: string | null
          name_ar?: string | null
          name_en?: string | null
          pdf_specification?: string | null
          pick_id: string
          printer?: string | null
          printer_en?: string | null
          published?: boolean
          q_id: string
          signatures_ar?: string | null
          signatures_en?: string | null
          slug: string
          tags?: string
          unit_ar?: string | null
          unit_en?: string | null
          updated_at?: string
          user_id?: string
          video_link?: string | null
          video_provider?: string | null
          watermark_ar?: string | null
          watermark_en?: string | null
          year_released: number
        }
        Update: {
          added_by?: string
          additional_images?: NonNullable<Json>
          back_face?: string | null
          back_info_ar?: string | null
          back_info_en?: string | null
          country_code?: string
          country_code_ext?: string | null
          country_id?: number
          created_at?: string
          date_released?: string | null
          date_released_text?: string | null
          deleted_at?: string | null
          denomination?: string
          description_ar?: string | null
          description_en?: string | null
          dimensions?: string | null
          featured?: boolean
          front_face?: string | null
          front_info_ar?: string | null
          front_info_en?: string | null
          id?: number
          issue_type?: string | null
          material_ar?: string | null
          material_en?: string | null
          meta_description?: string | null
          meta_img?: string | null
          meta_title?: string | null
          name_ar?: string | null
          name_en?: string | null
          pdf_specification?: string | null
          pick_id?: string
          printer?: string | null
          printer_en?: string | null
          published?: boolean
          q_id?: string
          signatures_ar?: string | null
          signatures_en?: string | null
          slug?: string
          tags?: string
          unit_ar?: string | null
          unit_en?: string | null
          updated_at?: string
          user_id?: string
          video_link?: string | null
          video_provider?: string | null
          watermark_ar?: string | null
          watermark_en?: string | null
          year_released?: number
        }
        Relationships: [
          {
            foreignKeyName: "qurtapedias_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_sections: {
        Row: {
          enabled: boolean
          key: string
          name_ar: string
          name_en: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          key: string
          name_ar: string
          name_en: string
          sort?: number
        }
        Update: {
          enabled?: boolean
          key?: string
          name_ar?: string
          name_en?: string
          sort?: number
        }
        Relationships: []
      }
      site_guides: {
        Row: {
          description_ar: string
          description_en: string
          example_ar: string
          example_en: string
          example_visible: boolean
          notice_ar: string
          notice_en: string
          notice_visible: boolean
          revision: number
          slug: string
          title_ar: string
          title_en: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          description_ar?: string
          description_en?: string
          example_ar?: string
          example_en?: string
          example_visible?: boolean
          notice_ar?: string
          notice_en?: string
          notice_visible?: boolean
          revision?: number
          slug: string
          title_ar: string
          title_en: string
          updated_at?: string
        }
        Update: {
          description_ar?: string
          description_en?: string
          example_ar?: string
          example_en?: string
          example_visible?: boolean
          notice_ar?: string
          notice_en?: string
          notice_visible?: boolean
          revision?: number
          slug?: string
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_media: {
        Row: {
          bucket: string
          content_type: string
          created_at: string
          file_name: string
          id: string
          kind: string
          path: string
          size: number
          slot: string | null
          source_field: string | null
          source_id: number | null
          source_table: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bucket?: string
          content_type?: string
          created_at?: string
          file_name: string
          id?: string
          kind: string
          path: string
          size?: number
          slot?: string | null
          source_field?: string | null
          source_id?: number | null
          source_table?: string | null
          updated_at?: string
        }
        Update: {
          bucket?: string
          content_type?: string
          created_at?: string
          file_name?: string
          id?: string
          kind?: string
          path?: string
          size?: number
          slot?: string | null
          source_field?: string | null
          source_id?: number | null
          source_table?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      site_policies: {
        Row: {
          body_ar: string
          body_en: string
          description_ar: string
          description_en: string
          revision: number
          slug: string
          title_ar: string
          title_en: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_ar?: string
          body_en?: string
          description_ar?: string
          description_en?: string
          revision?: number
          slug: string
          title_ar: string
          title_en: string
          updated_at?: string
        }
        Update: {
          body_ar?: string
          body_en?: string
          description_ar?: string
          description_en?: string
          revision?: number
          slug?: string
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: []
      }
      souq_conditions: {
        Row: {
          deleted_at: string | null
          detail_desc_ar: string
          detail_desc_en: string
          icon: string
          id: number
          name_ar: string
          name_en: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string | null
          detail_desc_ar?: string
          detail_desc_en?: string
          icon?: string
          id?: number
          name_ar: string
          name_en: string
        }
        Update: {
          deleted_at?: string | null
          detail_desc_ar?: string
          detail_desc_en?: string
          icon?: string
          id?: number
          name_ar?: string
          name_en?: string
        }
        Relationships: []
      }
      souq_grades: {
        Row: {
          code: string
          deleted_at: string | null
          id: number
          name_ar: string
          name_en: string
          pmg_scale: string
          qurtas_scale: string
          summary_ar: string
          summary_en: string
        }
        ComputedFields: never
        Insert: {
          code: string
          deleted_at?: string | null
          id?: number
          name_ar: string
          name_en: string
          pmg_scale?: string
          qurtas_scale?: string
          summary_ar?: string
          summary_en?: string
        }
        Update: {
          code?: string
          deleted_at?: string | null
          id?: number
          name_ar?: string
          name_en?: string
          pmg_scale?: string
          qurtas_scale?: string
          summary_ar?: string
          summary_en?: string
        }
        Relationships: []
      }
      souq_headlines: {
        Row: {
          deleted_at: string | null
          id: number
          name_ar: string
          name_en: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string | null
          id?: number
          name_ar: string
          name_en: string
        }
        Update: {
          deleted_at?: string | null
          id?: number
          name_ar?: string
          name_en?: string
        }
        Relationships: []
      }
      souq_items: {
        Row: {
          additional_images: NonNullable<Json>
          back_face: string
          condition_ids: number[]
          created_at: string
          deleted_at: string | null
          description_ar: string
          description_en: string
          discount: number
          discount_end: string | null
          discount_start: string | null
          discount_type: string
          featured: boolean
          front_face: string
          grade_id: number | null
          headline_id: number | null
          id: number
          is_demo: boolean
          order_code: string
          prefix: string
          published: boolean
          qurtapedia_id: number
          serial: string
          serial_color: string
          sold: boolean
          stock: number
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_images?: NonNullable<Json>
          back_face?: string
          condition_ids?: number[]
          created_at?: string
          deleted_at?: string | null
          description_ar?: string
          description_en?: string
          discount?: number
          discount_end?: string | null
          discount_start?: string | null
          discount_type?: string
          featured?: boolean
          front_face?: string
          grade_id?: number | null
          headline_id?: number | null
          id?: number
          is_demo?: boolean
          order_code: string
          prefix?: string
          published?: boolean
          qurtapedia_id: number
          serial?: string
          serial_color?: string
          sold?: boolean
          stock?: number
          unit_price?: number
          updated_at?: string
        }
        Update: {
          additional_images?: NonNullable<Json>
          back_face?: string
          condition_ids?: number[]
          created_at?: string
          deleted_at?: string | null
          description_ar?: string
          description_en?: string
          discount?: number
          discount_end?: string | null
          discount_start?: string | null
          discount_type?: string
          featured?: boolean
          front_face?: string
          grade_id?: number | null
          headline_id?: number | null
          id?: number
          is_demo?: boolean
          order_code?: string
          prefix?: string
          published?: boolean
          qurtapedia_id?: number
          serial?: string
          serial_color?: string
          sold?: boolean
          stock?: number
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "souq_items_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "souq_grades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "souq_items_headline_id_fkey"
            columns: ["headline_id"]
            isOneToOne: false
            referencedRelation: "souq_headlines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "souq_items_qurtapedia_id_fkey"
            columns: ["qurtapedia_id"]
            isOneToOne: false
            referencedRelation: "qurtapedias"
            referencedColumns: ["id"]
          },
        ]
      }
      souq_private: {
        Row: {
          buyer_member_id: string
          item_id: number
          purchase_date: string | null
          purchase_price: number | null
          views_count: number
        }
        ComputedFields: never
        Insert: {
          buyer_member_id?: string
          item_id: number
          purchase_date?: string | null
          purchase_price?: number | null
          views_count?: number
        }
        Update: {
          buyer_member_id?: string
          item_id?: number
          purchase_date?: string | null
          purchase_price?: number | null
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "souq_private_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "souq_items"
            referencedColumns: ["id"]
          },
        ]
      }
      souq_visits: {
        Row: {
          item_id: number
          visit_day: string
          visitor: string
        }
        ComputedFields: never
        Insert: {
          item_id: number
          visit_day?: string
          visitor: string
        }
        Update: {
          item_id?: number
          visit_day?: string
          visitor?: string
        }
        Relationships: [
          {
            foreignKeyName: "souq_visits_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "souq_items"
            referencedColumns: ["id"]
          },
        ]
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
      qurta_lot_catalog: {
        Row: {
          available_count: number | null
          created_at: string | null
          deleted_at: string | null
          discount_percent: number | null
          id: number | null
          name_ar: string | null
          name_en: string | null
          normal_price: number | null
          price: number | null
          published: boolean | null
          sort_code: string | null
          sort_key: string | null
          stock: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      admin_album_summary: {
        Args: {
          p_limit: number
          p_note: number
          p_offset: number
          p_search: string
        }
        Returns: Json
      }
      admin_approve_member: { Args: { p_member: string }; Returns: undefined }
      admin_cancel_order: { Args: { p_order: number }; Returns: undefined }
      admin_confirm_order: { Args: { p_order: number }; Returns: undefined }
      admin_credit_member: {
        Args: {
          p_account: string
          p_amount: number
          p_member_no: string
          p_note: string
        }
        Returns: Json
      }
      admin_member_directory: {
        Args: {
          p_desc: boolean
          p_group: string
          p_limit: number
          p_offset: number
          p_search: string
          p_sort: string
        }
        Returns: Json
      }
      admin_member_preview_totals: { Args: { p_member: string }; Returns: Json }
      admin_members: {
        Args: { p_limit: number; p_offset: number; p_search: string }
        Returns: Json
      }
      admin_members_sorted: {
        Args: {
          p_desc: boolean
          p_limit: number
          p_offset: number
          p_search: string
          p_sort: string
        }
        Returns: Json
      }
      admin_save_coupon: {
        Args: {
          p_active: boolean
          p_code: string
          p_expires: string
          p_for_all: boolean
          p_id: number
          p_member_nos: string
          p_note: string
          p_rule?: string
          p_starts: string
          p_type: string
          p_value: number
        }
        Returns: Json
      }
      admin_set_member_joined: {
        Args: { p_joined_at: string; p_member: string }
        Returns: undefined
      }
      admin_set_member_no: {
        Args: { p_member: string; p_member_no: string }
        Returns: undefined
      }
      admin_set_member_status: {
        Args: { p_active: boolean; p_member: string }
        Returns: undefined
      }
      admin_set_member_tier: {
        Args: { p_level: number; p_member: string }
        Returns: undefined
      }
      admin_update_member: {
        Args: {
          p_email: string
          p_full_name: string
          p_interests: string
          p_member: string
          p_member_no: string
          p_phone: string
          p_tier_level: number
        }
        Returns: undefined
      }
      apply_member_spend_upgrade: {
        Args: { p_member: string }
        Returns: undefined
      }
      archive_qurta_lot: { Args: { p_id: number }; Returns: undefined }
      cancel_member_order: {
        Args: { p_by: string; p_order: number; p_reason: string }
        Returns: boolean
      }
      cancel_qurta_lot_sale: { Args: { p_id: number }; Returns: undefined }
      expire_stale_orders: { Args: Record<PropertyKey, never>; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_member: { Args: { _user_id: string }; Returns: boolean }
      member_balance: {
        Args: { p_account: string; p_member: string }
        Returns: number
      }
      member_cancel_order: { Args: { p_order: number }; Returns: Json }
      member_checkout: {
        Args: {
          p_coupon: string
          p_items: Json
          p_member: string
          p_points: number
          p_subtotal: number
          p_wallet: number
        }
        Returns: Json
      }
      member_coupon: {
        Args: { p_code: string; p_member: string; p_subtotal: number }
        Returns: Record<string, unknown>
      }
      member_level_for_spend: {
        Args: { p_level: number; p_total: number }
        Returns: number
      }
      member_no_from_phone: {
        Args: { p_dial: string; p_phone: string }
        Returns: string
      }
      member_points_rate: {
        Args: {
          p_amount: number
          p_at: string
          p_level: number
          p_tier_since: string
        }
        Returns: number
      }
      my_checkout_info: { Args: Record<PropertyKey, never>; Returns: Json }
      my_membership: { Args: Record<PropertyKey, never>; Returns: Json }
      next_member_no: { Args: Record<PropertyKey, never>; Returns: string }
      qurta_lot_sort_key: { Args: { v: string }; Returns: string }
      qurtapedia_rating_overview: {
        Args: { p_device: string; p_member: string; p_notes: number[] }
        Returns: {
          average: number
          device_rated: boolean
          member_rated: boolean
          my_stars: number
          note_id: number
          ratings: number
        }[]
      }
      record_login_failure: {
        Args: {
          p_identifier: string
          p_member?: string
          p_method: string
          p_reason: string
        }
        Returns: undefined
      }
      record_souq_visit: {
        Args: { p_item: number; p_visitor: string }
        Returns: undefined
      }
      run_membership_daily: { Args: Record<PropertyKey, never>; Returns: Json }
      save_country: {
        Args: { p_continents: number[]; p_country: Json; p_id?: number }
        Returns: number
      }
      save_qurta_lot: { Args: { p_data: Json }; Returns: number }
      save_souq_item: {
        Args: { p_cost?: number; p_data: Json }
        Returns: number
      }
      sell_qurta_lot: {
        Args: { p_buyer: string; p_id: number; p_quantity: number }
        Returns: number
      }
      sync_geography_media: {
        Args: { p_fields: Json; p_id: number; p_name: string; p_table: string }
        Returns: undefined
      }
      sync_member_sale: { Args: { p_item: number }; Returns: undefined }
      sync_qurtas_media: {
        Args: {
          p_back: string
          p_extra: Json
          p_front: string
          p_id: number
          p_name: string
          p_table: string
        }
        Returns: undefined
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
