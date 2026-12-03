import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";

export type Reward = Database['public']['Tables']['rewards']['Row'];

export async function getRewards() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('rewards')
    .select('*')
    .order('item_name');
  
  if (error) throw error;
  return data;
}

export async function getRewardById(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('rewards')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

export async function createReward(reward: Omit<Reward, 'id' | 'created_at' | 'updated_at'>) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('rewards')
    .insert(reward)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteReward(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('rewards')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function updateReward(id: string, updates: Partial<Reward>) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('rewards')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}
