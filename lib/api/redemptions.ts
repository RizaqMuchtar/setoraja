import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";

export type Redemption = Database['public']['Tables']['redemptions']['Row'] & {
  resident?: { full_name: string; resident_code: string } | null;
  reward?: { item_name: string } | null;
};

export type Transaction = {
  id: string;
  receipt_number: string;
  resident_id: string;
  status: 'pending' | 'completed' | 'canceled';
  total_points: number;
  balance_after: number;
  transaction_date: string;
  fulfilled_at: string | null;
  fulfilled_by: string | null;
  resident?: { full_name: string; resident_code: string } | null;
  items?: {
    id: string;
    quantity: number;
    points_spent: number;
    reward: { item_name: string } | null;
  }[];
};

export async function getTransactions() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      *,
      resident:users!transactions_resident_id_fkey(full_name, resident_code),
      items:redemptions(id, quantity, points_spent, reward:rewards!redemptions_reward_id_fkey(item_name))
    `)
    .order('transaction_date', { ascending: false });

  if (error) throw error;
  return data as unknown as Transaction[];
}

export async function fulfillTransaction(id: string, officerId: string) {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const { error: headerError } = await supabase
    .from('transactions')
    .update({ status: 'completed', fulfilled_at: now, fulfilled_by: officerId })
    .eq('id', id);

  if (headerError) throw headerError;

  const { error: itemsError } = await supabase
    .from('redemptions')
    .update({ status: 'completed', fulfilled_at: now, fulfilled_by: officerId })
    .eq('transaction_id', id)
    .eq('status', 'pending');

  if (itemsError) throw itemsError;
}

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
