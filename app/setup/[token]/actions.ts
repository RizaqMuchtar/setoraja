"use server";

import { createOfficer } from "@/lib/api/auth";

const SETUP_TOKEN = process.env.SETUP_TOKEN || "setoraja-setup-9f3a";

export type RegisterOfficerInput = {
  token: string;
  fullName: string;
  username: string;
  email: string;
  password: string;
};

export async function registerOfficerAction(input: RegisterOfficerInput) {
  if (input.token !== SETUP_TOKEN) {
    throw new Error("Token setup tidak valid.");
  }

  const fullName = input.fullName?.trim();
  const username = input.username?.trim();
  const email = input.email?.trim();
  const password = input.password ?? "";

  if (!fullName) throw new Error("Nama lengkap wajib diisi.");
  if (!username) throw new Error("Username wajib diisi.");
  if (username.length < 3) throw new Error("Username minimal 3 karakter.");
  if (!email || !email.includes("@")) throw new Error("Email tidak valid.");
  if (password.length < 6) throw new Error("Password minimal 6 karakter.");

  await createOfficer({ fullName, username, email, password });

  return { username };
}
