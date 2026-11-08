import { getResidentSession } from "@/lib/auth/resident-session";
import { getActiveRewards, getResidentById } from "@/lib/api/resident-portal";
import { getCart } from "@/lib/api/cart";
import RewardsClient from "./rewards-client";

export default async function RewardsPage() {
  const session = await getResidentSession();
  const [rewards, profile, cart] = await Promise.all([
    getActiveRewards(),
    session ? getResidentById(session.id) : Promise.resolve(null),
    session ? getCart(session.id) : Promise.resolve([]),
  ]);

  return (
    <RewardsClient
      rewards={rewards}
      balance={profile?.total_points ?? 0}
      initialCart={cart}
    />
  );
}
