import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";

export type Deposit = Database['public']['Tables']['deposits']['Row'] & {
  resident?: { full_name: string; resident_code: string } | null;
  category?: { name: string; unit: string } | null;
};

export async function getDeposits(limit = 50) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('deposits')
    .select(`
      *,
      resident:users!deposits_resident_id_fkey(full_name, resident_code),
      category:waste_categories!deposits_category_id_fkey(name, unit)
    `)
    .order('deposit_date', { ascending: false })
    .limit(limit);
  
  if (error) throw error;
  return data as unknown as Deposit[];
}

export async function createDeposit(deposit: Omit<Database['public']['Tables']['deposits']['Insert'], 'id' | 'deposit_date'>) {
  const supabase = await createClient();
  
  // This should ideally be a stored procedure (RPC) for atomicity
  // For MVP, we use simple insert + update
  const { data, error } = await supabase
    .from('deposits')
    .insert(deposit)
    .select()
    .single();
  
  if (error) throw error;

  // Update user points
  const { error: updateError } = await supabase.rpc('increment_user_points', {
    user_id: deposit.resident_id,
    points: deposit.points_earned
  });

  if (updateError) {
    // In a real app, we'd handle rollback or use a trigger/RPC
    console.error("Failed to update points:", updateError);
  }

  return data;
}
