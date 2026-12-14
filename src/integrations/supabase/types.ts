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
      record_souq_visit: {
        Args: { p_item: number; p_visitor: string }
        Returns: undefined
      }
      save_country: {
        Args: { p_continents: number[]; p_country: Json; p_id?: number }
        Returns: number
      }
      save_souq_item: {
        Args: { p_cost?: number; p_data: Json }
        Returns: number
      }
      sync_geography_media: {
        Args: { p_fields: Json; p_id: number; p_name: string; p_table: string }
        Returns: undefined
      }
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
