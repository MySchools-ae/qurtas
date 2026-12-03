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
      save_country: {
        Args: { p_continents: number[]; p_country: Json; p_id?: number }
        Returns: number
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
