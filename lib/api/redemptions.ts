import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";

export type Redemption = Database['public']['Tables']['redemptions']['Row'] & {
  resident?: { full_name: string; resident_code: string } | null;
  reward?: { item_name: string } | null;
};

export async function getRedemptions() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('redemptions')
    .select(`
      *,
      resident:users!redemptions_resident_id_fkey(full_name, resident_code),
      reward:rewards!redemptions_reward_id_fkey(item_name)
    `)
    .order('redemption_date', { ascending: false });
  
  if (error) throw error;
  return data as unknown as Redemption[];
}

export async function fulfillRedemption(id: string, officerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('redemptions')
    .update({
      status: 'completed',
      fulfilled_at: new Date().toISOString(),
      fulfilled_by: officerId
    })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}
