"use server";

import { revalidatePath } from "next/cache";
import { fulfillRedemption } from "@/lib/api/redemptions";
import { verifySession } from "@/lib/auth/session";

export async function fulfillRedemptionAction(id: string) {
  const session = await verifySession();
  if (!session) {
    throw new Error("Sesi berakhir, silakan login ulang.");
  }

  await fulfillRedemption(id, session.id);
  revalidatePath("/admin/redemptions");
}
