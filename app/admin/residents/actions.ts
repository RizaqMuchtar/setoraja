"use server";

import { revalidatePath } from "next/cache";
import {
  updateResidentStatus,
  resetResidentPassword,
} from "@/lib/api/residents";
import { hashPassword } from "@/lib/auth/password";

export async function updateResidentStatusAction(
  id: string,
  status: "active" | "blocked"
) {
  if (!id) throw new Error("ID warga tidak valid.");
  if (status !== "active" && status !== "blocked") {
    throw new Error("Status tidak valid.");
  }

  await updateResidentStatus(id, status);
  revalidatePath("/admin/residents");
}

export async function resetResidentPasswordAction(
  id: string,
  newPassword: string
) {
  if (!id) throw new Error("ID warga tidak valid.");
  if (!newPassword || newPassword.length < 6) {
    throw new Error("Password minimal 6 karakter.");
  }

  const newPasswordHash = hashPassword(newPassword);
  await resetResidentPassword(id, newPasswordHash);
  revalidatePath("/admin/residents");
}
