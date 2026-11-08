import { getResidentSession } from "@/lib/auth/resident-session";
import {
  getResidentDeposits,
  getResidentRedemptions,
} from "@/lib/api/resident-portal";
import HistoryClient from "./history-client";

export default async function HistoryPage() {
  const session = await getResidentSession();
  if (!session) return null;

  const [deposits, redemptions] = await Promise.all([
    getResidentDeposits(session.id),
    getResidentRedemptions(session.id),
  ]);

  return <HistoryClient deposits={deposits} redemptions={redemptions} />;
}
