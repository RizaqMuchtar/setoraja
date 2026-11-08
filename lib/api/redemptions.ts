import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";

export type Redemption = Database['public']['Tables']['redemptions']['Row'] & {
  users?: { full_name: string; resident_code: string };
  rewards?: { item_name: string };
};

export async function getRedemptions() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('redemptions')
    .select(`
      *,
      users:resident_id(full_name, resident_code),
      rewards:reward_id(item_name)
    `)
    .order('redemption_date', { ascending: false });
  
  if (error) throw error;
  return data as Redemption[];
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
