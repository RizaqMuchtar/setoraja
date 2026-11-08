import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";

export type Resident = Database['public']['Tables']['users']['Row'];

export async function getResidents(query?: string) {
  const supabase = await createClient();
  let builder = supabase
    .from('users')
    .select('*')
    .eq('role', 'resident')
    .order('full_name');
  
  if (query) {
    builder = builder.or(`full_name.ilike.%${query}%,resident_code.ilike.%${query}%`);
  }
  
  const { data, error } = await builder;
  
  if (error) throw error;
  return data;
}

export async function updateResidentStatus(id: string, status: 'active' | 'blocked') {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('users')
    .update({ status })
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function resetResidentPassword(id: string, newPasswordHash: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('users')
    .update({ password_hash: newPasswordHash })
    .eq('id', id);
  
  if (error) throw error;
}
