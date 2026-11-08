"use server";

import { revalidatePath } from "next/cache";
import { createResident } from "@/lib/api/residents";
import { hashPassword } from "@/lib/auth/password";

export type CreateResidentInput = {
  fullName: string;
  username: string;
  email: string;
  address: string;
  password: string;
};

export type CreateResidentResult =
  | { ok: true; residentCode: string }
  | { ok: false; message: string };

export async function createResidentAction(
  input: CreateResidentInput
): Promise<CreateResidentResult> {
  const fullName = input.fullName?.trim();
  const username = input.username?.trim();
  const email = input.email?.trim();
  const address = input.address?.trim();
  const password = input.password ?? "";

  if (!fullName) return { ok: false, message: "Nama lengkap wajib diisi." };
  if (!username || username.length < 3) {
    return { ok: false, message: "Username minimal 3 karakter." };
  }
  if (!email || !email.includes("@")) {
    return { ok: false, message: "Email tidak valid." };
  }
  if (!address) return { ok: false, message: "Alamat wajib diisi." };
  if (password.length < 6) {
    return { ok: false, message: "Password minimal 6 karakter." };
  }

  try {
    const resident = await createResident({
      fullName,
      username,
      email,
      address,
      passwordHash: hashPassword(password),
    });

    revalidatePath("/admin/residents");

    return { ok: true, residentCode: resident.resident_code };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Gagal menambah warga. Coba lagi.",
    };
  }
}
