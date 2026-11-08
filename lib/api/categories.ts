import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";

export type WasteCategory = Database['public']['Tables']['waste_categories']['Row'];

export async function getCategories() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('waste_categories')
    .select('*')
    .order('name');
  
  if (error) throw error;
  return data;
}

export async function createCategory(category: Omit<WasteCategory, 'id' | 'created_at'>) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('waste_categories')
    .insert(category)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateCategory(id: string, updates: Partial<WasteCategory>) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('waste_categories')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}

export async function deleteCategory(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('waste_categories')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
}
