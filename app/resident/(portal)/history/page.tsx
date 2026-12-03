import { getResidentSession } from "@/lib/auth/resident-session";
import {
  getResidentDeposits,
  getResidentTransactions,
  getResidentById,
} from "@/lib/api/resident-portal";
import HistoryClient from "./history-client";

export default async function HistoryPage() {
  const session = await getResidentSession();
  if (!session) return null;

  const [deposits, transactions, resident] = await Promise.all([
    getResidentDeposits(session.id),
    getResidentTransactions(session.id),
    getResidentById(session.id),
  ]);

  return (
    <HistoryClient
      deposits={deposits}
      transactions={transactions}
      resident={{
        full_name: resident?.full_name ?? "-",
        resident_code: resident?.resident_code ?? "-",
      }}
    />
  );
}
