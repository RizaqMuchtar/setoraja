import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";

export type ResidentProfile = Database['public']['Tables']['users']['Row'];
export type RewardItem = Database['public']['Tables']['rewards']['Row'];

export type ResidentDeposit = {
  id: string;
  weight: number;
  points_earned: number;
  deposit_date: string;
  category: { name: string; unit: string } | null;
};

export type ResidentRedemption = {
  id: string;
  quantity: number;
  points_spent: number;
  status: 'pending' | 'completed' | 'canceled';
  redemption_date: string;
  reward: { item_name: string } | null;
};

export async function getResidentById(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data as ResidentProfile | null;
}

export async function getActiveRewards() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('rewards')
    .select('*')
    .eq('is_active', true)
    .order('item_name');

  if (error) throw error;
  return data as RewardItem[];
}

export async function getResidentDeposits(residentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('deposits')
    .select(`
      id,
      weight,
      points_earned,
      deposit_date,
      category:waste_categories!deposits_category_id_fkey(name, unit)
    `)
    .eq('resident_id', residentId)
    .order('deposit_date', { ascending: false });

  if (error) throw error;
  return data as unknown as ResidentDeposit[];
}

export async function getResidentRedemptions(residentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('redemptions')
    .select(`
      id,
      quantity,
      points_spent,
      status,
      redemption_date,
      reward:rewards!redemptions_reward_id_fkey(item_name)
    `)
    .eq('resident_id', residentId)
    .order('redemption_date', { ascending: false });

  if (error) throw error;
  return data as unknown as ResidentRedemption[];
}

export type ResidentTransaction = {
  id: string;
  receipt_number: string;
  status: 'pending' | 'completed' | 'canceled';
  total_points: number;
  balance_after: number;
  transaction_date: string;
  items: {
    quantity: number;
    points_spent: number;
    reward: { item_name: string } | null;
  }[];
};

export async function getResidentTransactions(residentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      id,
      receipt_number,
      status,
      total_points,
      balance_after,
      transaction_date,
      items:redemptions(quantity, points_spent, reward:rewards!redemptions_reward_id_fkey(item_name))
    `)
    .eq('resident_id', residentId)
    .order('transaction_date', { ascending: false });

  if (error) throw error;
  return data as unknown as ResidentTransaction[];
}

/**
 * Memanggil RPC `redeem_reward` (atomic) yang memvalidasi poin & stok,
 * lalu memotong poin, mengurangi stok, dan membuat record penukaran.
 * Return: { ok, message, new_balance? }
 */
export async function redeemReward(
  residentId: string,
  items: { reward_id: string; quantity: number }[]
) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('redeem_reward', {
    p_resident_id: residentId,
    p_items: items,
  });

  if (error) throw error;
  return data as {
    ok: boolean;
    message: string;
    new_balance?: number;
    points_spent?: number;
  };
}

export async function updateResidentProfile(
  id: string,
  input: { fullName: string; address: string }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('users')
    .update({
      full_name: input.fullName,
      address: input.address,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) throw error;
}

export async function updateResidentPassword(id: string, passwordHash: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('users')
    .update({ password_hash: passwordHash, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}
