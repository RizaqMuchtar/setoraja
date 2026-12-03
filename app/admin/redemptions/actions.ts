"use server";

import { revalidatePath } from "next/cache";
import { fulfillRedemption, fulfillTransaction } from "@/lib/api/redemptions";
import { verifySession } from "@/lib/auth/session";

export async function fulfillRedemptionAction(id: string) {
  const session = await verifySession();
  if (!session) {
    throw new Error("Sesi berakhir, silakan login ulang.");
  }

  await fulfillRedemption(id, session.id);
  revalidatePath("/admin/redemptions");
}

export async function fulfillTransactionAction(id: string) {
  const session = await verifySession();
  if (!session) {
    throw new Error("Sesi berakhir, silakan login ulang.");
  }

  await fulfillTransaction(id, session.id);
  revalidatePath("/admin/redemptions");
}
