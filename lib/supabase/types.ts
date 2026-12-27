export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          currency: string;
          month_start_day: number;
          opening_balance_paise: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          currency?: string;
          month_start_day?: number;
          opening_balance_paise?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          currency?: string;
          month_start_day?: number;
          opening_balance_paise?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: "income" | "expense";
          color: string;
          icon: string;
          is_archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          type: "income" | "expense";
          color?: string;
          icon?: string;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          type?: "income" | "expense";
          color?: string;
          icon?: string;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      recurring_rules: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          type: "income" | "expense";
          amount_paise: number;
          description: string;
          notes: string | null;
          frequency: "daily" | "weekly" | "biweekly" | "monthly" | "yearly";
          interval_count: number;
          start_date: string;
          end_date: string | null;
          next_run_date: string;
          last_run_date: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          category_id: string;
          type: "income" | "expense";
          amount_paise: number;
          description: string;
          notes?: string | null;
          frequency: "daily" | "weekly" | "biweekly" | "monthly" | "yearly";
          interval_count?: number;
          start_date: string;
          end_date?: string | null;
          next_run_date: string;
          last_run_date?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string;
          type?: "income" | "expense";
          amount_paise?: number;
          description?: string;
          notes?: string | null;
          frequency?: "daily" | "weekly" | "biweekly" | "monthly" | "yearly";
          interval_count?: number;
          start_date?: string;
          end_date?: string | null;
          next_run_date?: string;
          last_run_date?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_recurring_rules_user_category";
            columns: ["user_id", "category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          recurring_rule_id: string | null;
          type: "income" | "expense";
          amount_paise: number;
          occurred_on: string;
          description: string;
          notes: string | null;
          occurrence_key: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          category_id: string;
          recurring_rule_id?: string | null;
          type: "income" | "expense";
          amount_paise: number;
          occurred_on: string;
          description: string;
          notes?: string | null;
          occurrence_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string;
          recurring_rule_id?: string | null;
          type?: "income" | "expense";
          amount_paise?: number;
          occurred_on?: string;
          description?: string;
          notes?: string | null;
          occurrence_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_transactions_user_category";
            columns: ["user_id", "category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["user_id", "id"];
          },
          {
            foreignKeyName: "fk_transactions_user_recurring_rule";
            columns: ["user_id", "recurring_rule_id"];
            isOneToOne: false;
            referencedRelation: "recurring_rules";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      budgets: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          month: string;
          limit_paise: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          category_id: string;
          month: string;
          limit_paise: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string;
          month?: string;
          limit_paise?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_budgets_user_category";
            columns: ["user_id", "category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      process_due_recurring_rules: {
        Args: {
          p_as_of?: string;
        };
        Returns: number;
      };
      reassign_and_delete_category: {
        Args: {
          p_source_id: string;
          p_target_id: string;
          p_budget_conflict?: string;
        };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
