export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          resident_code: string
          full_name: string
          username: string
          email: string
          address: string
          role: 'resident' | 'officer'
          total_points: number
          status: 'active' | 'blocked'
          avatar_url: string | null
          created_at: string
          updated_at: string
          password_hash: string
        }
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['users']['Insert']>
      }
      waste_categories: {
        Row: {
          id: string
          name: string
          unit: string
          point_multiplier: number
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['waste_categories']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['waste_categories']['Insert']>
      }
      rewards: {
        Row: {
          id: string
          item_name: string
          point_cost: number
          stock_quantity: number
          supplier: string | null
          image_url: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['rewards']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['rewards']['Insert']>
      }
      deposits: {
        Row: {
          id: string
          resident_id: string
          officer_id: string
          category_id: string
          weight: number
          points_earned: number
          deposit_date: string
        }
        Insert: Omit<Database['public']['Tables']['deposits']['Row'], 'id' | 'deposit_date'>
        Update: Partial<Database['public']['Tables']['deposits']['Insert']>
      }
      redemptions: {
        Row: {
          id: string
          resident_id: string
          reward_id: string
          quantity: number
          points_spent: number
          status: 'pending' | 'completed' | 'canceled'
          redemption_date: string
          fulfilled_at: string | null
          fulfilled_by: string | null
        }
        Insert: Omit<Database['public']['Tables']['redemptions']['Row'], 'id' | 'redemption_date' | 'fulfilled_at' | 'fulfilled_by'>
        Update: Partial<Database['public']['Tables']['redemptions']['Insert']>
      }
    }
  }
}
