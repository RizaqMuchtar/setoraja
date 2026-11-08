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

export async function createResident(input: {
  fullName: string;
  username: string;
  email: string;
  address: string;
  passwordHash: string;
}) {
  const supabase = await createClient();

  // Format kode warga sesuai PRD: WRG-[4 digit acak]-RW06
  const residentCode = `WRG-${Math.floor(1000 + Math.random() * 9000)}-RW06`;

  const { data, error } = await supabase
    .from('users')
    .insert({
      resident_code: residentCode,
      full_name: input.fullName,
      username: input.username,
      email: input.email,
      address: input.address,
      role: 'resident',
      status: 'active',
      total_points: 0,
      avatar_url: null,
      password_hash: input.passwordHash,
    })
    .select()
    .single();

  if (error) {
    // 23505 = unique violation (username / email / resident_code sudah dipakai)
    if (error.code === '23505') {
      const detail = `${error.details ?? ''} ${error.message ?? ''}`.toLowerCase();
      if (detail.includes('username')) {
        throw new Error('Username sudah dipakai. Pilih username lain.');
      }
      if (detail.includes('email')) {
        throw new Error('Email sudah terdaftar. Gunakan email lain.');
      }
      if (detail.includes('resident_code')) {
        throw new Error('Kode warga bentrok. Coba simpan sekali lagi.');
      }
      throw new Error('Data warga sudah terdaftar (username/email duplikat).');
    }
    throw error;
  }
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
