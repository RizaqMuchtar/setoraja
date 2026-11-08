import { getDeposits } from "@/lib/api/deposits";
import DepositsClient from "./deposits-client";

// Data selalu diambil terbaru dari Supabase (bukan di-cache).
export const dynamic = "force-dynamic";

export default async function DepositsPage() {
  const deposits = (await getDeposits(50)) ?? [];

  return <DepositsClient initialDeposits={deposits} />;
}
