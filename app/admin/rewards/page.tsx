import { getRewards } from "@/lib/api/rewards";
import RewardsClient from "./rewards-client";

// Data selalu diambil terbaru dari Supabase (bukan di-cache).
export const dynamic = "force-dynamic";

export default async function RewardsPage() {
  const rewards = (await getRewards()) ?? [];

  return <RewardsClient initialRewards={rewards} />;
}
