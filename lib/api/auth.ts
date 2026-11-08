import { createClient } from "@/lib/supabase/server";
import { verifyPassword, hashPassword } from "@/lib/auth/password";

export type Officer = {
  id: string;
  username: string;
  fullName: string;
  role: string;
};

export type AuthResult =
  | { ok: true; officer: Officer }
  | { ok: false; reason: "invalid" | "blocked" };

/**
 * Verifikasi login admin (officer) langsung ke tabel `users`.
 */
export async function authenticateOfficer(
  username: string,
  password: string
): Promise<AuthResult> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("users")
    .select("id, username, full_name, role, status, password_hash")
    .eq("username", username)
    .eq("role", "officer")
    .maybeSingle();

  if (error) throw error;
  if (!data) return { ok: false, reason: "invalid" };
  if (data.status !== "active") return { ok: false, reason: "blocked" };
  if (!verifyPassword(password, data.password_hash)) {
    return { ok: false, reason: "invalid" };
  }

  return {
    ok: true,
    officer: {
      id: data.id,
      username: data.username,
      fullName: data.full_name,
      role: data.role,
    },
  };
}

/**
 * Ambil data officer berdasarkan username (tanpa cek password).
 * Dipakai untuk me-resolve id officer saat login mode .env.local.
 */
export async function getOfficerByUsername(username: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("users")
    .select("id, username, full_name, role")
    .eq("username", username)
    .eq("role", "officer")
    .maybeSingle();

  if (error) return null;
  return data;
}

/**
 * Ambil satu officer apa saja (untuk fallback id login mode .env.local).
 */
export async function getAnyOfficer() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("users")
    .select("id, username, full_name, role")
    .eq("role", "officer")
    .limit(1)
    .maybeSingle();

  if (error) return null;
  return data;
}

/**
 * Membuat akun petugas (officer) baru. Dipakai oleh halaman setup/backdoor.
 */
export async function createOfficer(input: {
  fullName: string;
  username: string;
  email: string;
  password: string;
}) {
  const supabase = await createClient();

  const residentCode = `OFF-${Date.now().toString().slice(-6)}-RW06`;

  const { data, error } = await supabase
    .from("users")
    .insert({
      resident_code: residentCode,
      full_name: input.fullName,
      username: input.username,
      email: input.email,
      address: "Pos RW06",
      role: "officer",
      status: "active",
      password_hash: hashPassword(input.password),
    })
    .select("id, username")
    .single();

  if (error) throw error;
  return data;
}
