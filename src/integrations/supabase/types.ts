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
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          entity: string
          entity_id: string | null
          id: number
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          entity: string
          entity_id?: string | null
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          entity?: string
          entity_id?: string | null
          id?: never
        }
        Relationships: []
      }
      commission_entries: {
        Row: {
          amount: number
          base_amount: number
          beneficiary_type: string
          created_at: string
          id: string
          influencer_id: string | null
          payment_id: string
          payout_id: string | null
          rate: number
          sale_id: string
          seller_id: string | null
        }
        Insert: {
          amount: number
          base_amount: number
          beneficiary_type: string
          created_at?: string
          id?: string
          influencer_id?: string | null
          payment_id: string
          payout_id?: string | null
          rate: number
          sale_id: string
          seller_id?: string | null
        }
        Update: {
          amount?: number
          base_amount?: number
          beneficiary_type?: string
          created_at?: string
          id?: string
          influencer_id?: string | null
          payment_id?: string
          payout_id?: string | null
          rate?: number
          sale_id?: string
          seller_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_entries_influencer_id_fkey"
            columns: ["influencer_id"]
            isOneToOne: false
            referencedRelation: "influencers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_entries_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "sale_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_entries_payout_id_fkey"
            columns: ["payout_id"]
            isOneToOne: false
            referencedRelation: "commission_payouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_entries_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_entries_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_payouts: {
        Row: {
          amount: number
          beneficiary_type: string
          created_at: string
          id: string
          influencer_id: string | null
          method: string | null
          note: string | null
          paid_at: string
          recorded_by: string | null
          seller_id: string | null
        }
        Insert: {
          amount: number
          beneficiary_type: string
          created_at?: string
          id?: string
          influencer_id?: string | null
          method?: string | null
          note?: string | null
          paid_at?: string
          recorded_by?: string | null
          seller_id?: string | null
        }
        Update: {
          amount?: number
          beneficiary_type?: string
          created_at?: string
          id?: string
          influencer_id?: string | null
          method?: string | null
          note?: string | null
          paid_at?: string
          recorded_by?: string | null
          seller_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_payouts_influencer_id_fkey"
            columns: ["influencer_id"]
            isOneToOne: false
            referencedRelation: "influencers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_payouts_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_payouts_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string | null
          handled_by: string | null
          id: string
          message: string
          name: string
          status: string
          subject: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          handled_by?: string | null
          id?: string
          message: string
          name: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          handled_by?: string | null
          id?: string
          message?: string
          name?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      influencers: {
        Row: {
          commission_rate: number
          created_at: string
          id: string
          instagram: string | null
          name: string
          status: string
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          commission_rate?: number
          created_at?: string
          id?: string
          instagram?: string | null
          name: string
          status?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          commission_rate?: number
          created_at?: string
          id?: string
          instagram?: string | null
          name?: string
          status?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          cep: string | null
          cidade: string | null
          code: string
          created_at: string
          customer_cpf: string | null
          customer_email: string | null
          customer_name: string
          customer_whatsapp: string
          endereco: string | null
          estado: string | null
          fulfillment_status: string
          id: string
          items: Json
          packed_at: string | null
          payment_method: string
          payment_status: string
          pix_key: string
          shipped_at: string | null
          total_amount: number
          tracking_code: string | null
          updated_at: string | null
          updated_by: string | null
          updated_by_name: string | null
          vizzo_insert_id: number | null
        }
        Insert: {
          cep?: string | null
          cidade?: string | null
          code?: string
          created_at?: string
          customer_cpf?: string | null
          customer_email?: string | null
          customer_name: string
          customer_whatsapp: string
          endereco?: string | null
          estado?: string | null
          fulfillment_status?: string
          id?: string
          items?: Json
          packed_at?: string | null
          payment_method?: string
          payment_status?: string
          pix_key?: string
          shipped_at?: string | null
          total_amount: number
          tracking_code?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_name?: string | null
          vizzo_insert_id?: number | null
        }
        Update: {
          cep?: string | null
          cidade?: string | null
          code?: string
          created_at?: string
          customer_cpf?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_whatsapp?: string
          endereco?: string | null
          estado?: string | null
          fulfillment_status?: string
          id?: string
          items?: Json
          packed_at?: string | null
          payment_method?: string
          payment_status?: string
          pix_key?: string
          shipped_at?: string | null
          total_amount?: number
          tracking_code?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_name?: string | null
          vizzo_insert_id?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          commission_rate: number
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          role: string
          status: string
          updated_at: string
        }
        Insert: {
          commission_rate?: number
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          role?: string
          status?: string
          updated_at?: string
        }
        Update: {
          commission_rate?: number
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          role?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      sale_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          product_name: string
          quantity: number
          sale_id: string
          subtotal: number | null
          unit_price: number
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          product_name: string
          quantity: number
          sale_id: string
          subtotal?: number | null
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          product_name?: string
          quantity?: number
          sale_id?: string
          subtotal?: number | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_fulfillment: {
        Row: {
          created_at: string
          packed_at: string | null
          sale_id: string
          shipped_at: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          packed_at?: string | null
          sale_id: string
          shipped_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          packed_at?: string | null
          sale_id?: string
          shipped_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sale_fulfillment_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: true
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_fulfillment_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          kind: string
          note: string | null
          paid_at: string
          recorded_by: string | null
          sale_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          paid_at?: string
          recorded_by?: string | null
          sale_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          paid_at?: string
          recorded_by?: string | null
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          code: number
          created_at: string
          created_by: string | null
          customer_name: string
          customer_whatsapp: string | null
          id: string
          influencer_id: string | null
          influencer_name: string | null
          influencer_rate: number
          notes: string | null
          payment_status: string
          received_amount: number
          sale_date: string
          seller_id: string
          seller_rate: number
          total_amount: number
          updated_at: string
        }
        Insert: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          code?: never
          created_at?: string
          created_by?: string | null
          customer_name: string
          customer_whatsapp?: string | null
          id?: string
          influencer_id?: string | null
          influencer_name?: string | null
          influencer_rate?: number
          notes?: string | null
          payment_status?: string
          received_amount?: number
          sale_date?: string
          seller_id: string
          seller_rate?: number
          total_amount?: number
          updated_at?: string
        }
        Update: {
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          code?: never
          created_at?: string
          created_by?: string | null
          customer_name?: string
          customer_whatsapp?: string | null
          id?: string
          influencer_id?: string | null
          influencer_name?: string | null
          influencer_rate?: number
          notes?: string | null
          payment_status?: string
          received_amount?: number
          sale_date?: string
          seller_id?: string
          seller_rate?: number
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_influencer_id_fkey"
            columns: ["influencer_id"]
            isOneToOne: false
            referencedRelation: "influencers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_sale_payment: {
        Args: {
          p_amount: number
          p_note?: string
          p_paid_at?: string
          p_sale_id: string
        }
        Returns: string
      }
      admin_influencer_report: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          commission_accumulated: number
          commission_available: number
          commission_paid: number
          commission_pending: number
          commission_rate: number
          influencer_id: string
          instagram: string
          name: string
          sales_count: number
          status: string
          total_received: number
          total_sold: number
          whatsapp: string
        }[]
      }
      admin_seller_report: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          commission_accumulated: number
          commission_available: number
          commission_paid: number
          commission_pending: number
          commission_rate: number
          email: string
          full_name: string
          role: string
          sales_count: number
          seller_id: string
          status: string
          total_received: number
          total_sold: number
        }[]
      }
      cancel_sale: {
        Args: { p_reason: string; p_refund?: boolean; p_sale_id: string }
        Returns: undefined
      }
      create_commission_payout: {
        Args: {
          p_beneficiary: string
          p_method?: string
          p_note?: string
          p_paid_at?: string
          p_type: string
        }
        Returns: string
      }
      audit_order_payment: { Args: { p_action: string; p_order_id: string }; Returns: undefined }
      create_order: { Args: { p_order: Json }; Returns: Json }
      create_sale: { Args: { p_sale: Json }; Returns: string }
      delete_commission_payout: { Args: { p_payout_id: string }; Returns: undefined }
      delete_influencer: { Args: { p_influencer_id: string }; Returns: undefined }
      delete_order: { Args: { p_order_id: string }; Returns: boolean }
      delete_sale: { Args: { p_sale_id: string }; Returns: undefined }
      delete_sale_payment: { Args: { p_payment_id: string }; Returns: undefined }
      get_order_status: { Args: { p_code: string; p_whatsapp_suffix: string }; Returns: Json }
      get_orders_by_whatsapp: {
        Args: { p_whatsapp: string }
        Returns: {
          code: string
          created_at: string
          fulfillment_status: string
          payment_status: string
          total_amount: number
        }[]
      }
      reopen_sale: { Args: { p_sale_id: string }; Returns: undefined }
      update_commission_payout: {
        Args: { p_method?: string; p_note?: string; p_paid_at?: string; p_payout_id: string }
        Returns: undefined
      }
      update_sale: { Args: { p_sale: Json; p_sale_id: string }; Returns: undefined }
      update_sale_payment: {
        Args: { p_amount: number; p_note?: string; p_paid_at?: string; p_payment_id: string }
        Returns: undefined
      }
      list_active_influencers: {
        Args: never
        Returns: {
          id: string
          name: string
        }[]
      }
      list_packing_items: {
        Args: { p_sale_ids: string[] }
        Returns: Json
      }
      list_packing_sales: { Args: never; Returns: Json }
      my_commission_summary: { Args: never; Returns: Json }
      refund_sale_payment: {
        Args: { p_amount: number; p_note?: string; p_sale_id: string }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
