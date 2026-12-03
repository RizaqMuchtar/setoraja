import { getTransactions } from "@/lib/api/redemptions";
import RedemptionsClient from "./redemptions-client";

// Data selalu diambil terbaru dari Supabase (bukan di-cache).
export const dynamic = "force-dynamic";

export default async function RedemptionsPage() {
  const transactions = (await getTransactions()) ?? [];

  return <RedemptionsClient initialTransactions={transactions} />;
}
