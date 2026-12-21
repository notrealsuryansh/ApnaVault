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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      documents: {
        Row: {
          document_name: string
          document_type: Database["public"]["Enums"]["document_type"]
          family_member_id: string
          file_size: number | null
          file_url: string
          id: string
          notes: string | null
          owner_id: string
          uploaded_at: string | null
        }
        Insert: {
          document_name: string
          document_type: Database["public"]["Enums"]["document_type"]
          family_member_id: string
          file_size?: number | null
          file_url: string
          id?: string
          notes?: string | null
          owner_id: string
          uploaded_at?: string | null
        }
        Update: {
          document_name?: string
          document_type?: Database["public"]["Enums"]["document_type"]
          family_member_id?: string
          file_size?: number | null
          file_url?: string
          id?: string
          notes?: string | null
          owner_id?: string
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_family_member_id_fkey"
            columns: ["family_member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      family_members: {
        Row: {
          aadhaar_number: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string | null
          full_name: string
          id: string
          owner_id: string
          pan_number: string | null
          phone: string | null
          profile_photo_url: string | null
          relation: string
          updated_at: string | null
        }
        Insert: {
          aadhaar_number?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          full_name: string
          id?: string
          owner_id: string
          pan_number?: string | null
          phone?: string | null
          profile_photo_url?: string | null
          relation: string
          updated_at?: string | null
        }
        Update: {
          aadhaar_number?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          full_name?: string
          id?: string
          owner_id?: string
          pan_number?: string | null
          phone?: string | null
          profile_photo_url?: string | null
          relation?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      insurance_policies: {
        Row: {
          created_at: string | null
          family_member_id: string
          id: string
          insurance_company: string
          insurance_type: Database["public"]["Enums"]["insurance_type"]
          is_active: boolean | null
          next_due_date: string
          notes: string | null
          owner_id: string
          payment_frequency: Database["public"]["Enums"]["payment_frequency"]
          policy_document_url: string | null
          policy_end_date: string | null
          policy_name: string
          policy_number: string
          policy_start_date: string | null
          premium_amount: number
          sum_assured: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          family_member_id: string
          id?: string
          insurance_company: string
          insurance_type: Database["public"]["Enums"]["insurance_type"]
          is_active?: boolean | null
          next_due_date: string
          notes?: string | null
          owner_id: string
          payment_frequency: Database["public"]["Enums"]["payment_frequency"]
          policy_document_url?: string | null
          policy_end_date?: string | null
          policy_name: string
          policy_number: string
          policy_start_date?: string | null
          premium_amount: number
          sum_assured?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          family_member_id?: string
          id?: string
          insurance_company?: string
          insurance_type?: Database["public"]["Enums"]["insurance_type"]
          is_active?: boolean | null
          next_due_date?: string
          notes?: string | null
          owner_id?: string
          payment_frequency?: Database["public"]["Enums"]["payment_frequency"]
          policy_document_url?: string | null
          policy_end_date?: string | null
          policy_name?: string
          policy_number?: string
          policy_start_date?: string | null
          premium_amount?: number
          sum_assured?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "insurance_policies_family_member_id_fkey"
            columns: ["family_member_id"]
            isOneToOne: false
            referencedRelation: "family_members"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_history: {
        Row: {
          amount_paid: number
          created_at: string | null
          id: string
          notes: string | null
          owner_id: string
          payment_date: string
          payment_method: string | null
          policy_id: string
        }
        Insert: {
          amount_paid: number
          created_at?: string | null
          id?: string
          notes?: string | null
          owner_id: string
          payment_date: string
          payment_method?: string | null
          policy_id: string
        }
        Update: {
          amount_paid?: number
          created_at?: string | null
          id?: string
          notes?: string | null
          owner_id?: string
          payment_date?: string
          payment_method?: string | null
          policy_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_history_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "insurance_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string
          id: string
          phone: string | null
          pin_code: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name: string
          id: string
          phone?: string | null
          pin_code?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          pin_code?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vault_access: {
        Row: {
          access_level: string
          created_at: string | null
          id: string
          manager_email: string
          status: string
          vault_owner_id: string
        }
        Insert: {
          access_level?: string
          created_at?: string | null
          id?: string
          manager_email: string
          status?: string
          vault_owner_id: string
        }
        Update: {
          access_level?: string
          created_at?: string | null
          id?: string
          manager_email?: string
          status?: string
          vault_owner_id?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          created_at: string | null
          days_before: number
          id: string
          owner_id: string
          policy_id: string
          reminder_date: string
          sent_at: string | null
          status: Database["public"]["Enums"]["reminder_status"] | null
        }
        Insert: {
          created_at?: string | null
          days_before: number
          id?: string
          owner_id: string
          policy_id: string
          reminder_date: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["reminder_status"] | null
        }
        Update: {
          created_at?: string | null
          days_before?: number
          id?: string
          owner_id?: string
          policy_id?: string
          reminder_date?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["reminder_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "reminders_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "insurance_policies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      document_type:
      | "aadhaar"
      | "pan"
      | "insurance_policy"
      | "driving_license"
      | "vehicle_rc"
      | "medical_report"
      | "birth_certificate"
      | "passport"
      | "other"
      insurance_type:
      | "life_insurance"
      | "health_insurance"
      | "vehicle_insurance"
      | "home_insurance"
      | "travel_insurance"
      | "other"
      payment_frequency:
      | "monthly"
      | "quarterly"
      | "half_yearly"
      | "yearly"
      | "one_time"
      reminder_status: "pending" | "sent" | "acknowledged" | "missed"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never,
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
      document_type: [
        "aadhaar",
        "pan",
        "insurance_policy",
        "driving_license",
        "vehicle_rc",
        "medical_report",
        "birth_certificate",
        "passport",
        "other",
      ],
      insurance_type: [
        "life_insurance",
        "health_insurance",
        "vehicle_insurance",
        "home_insurance",
        "travel_insurance",
        "other",
      ],
      payment_frequency: [
        "monthly",
        "quarterly",
        "half_yearly",
        "yearly",
        "one_time",
      ],
      reminder_status: ["pending", "sent", "acknowledged", "missed"],
    },
  },
} as const
