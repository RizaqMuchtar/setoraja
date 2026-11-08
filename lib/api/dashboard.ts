import { createClient } from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";
import { getDeposits, type Deposit } from "@/lib/api/deposits";

type Reward = Database['public']['Tables']['rewards']['Row'];

export type DashboardData = {
  totalWasteThisMonth: number;
  activeResidentsCount: number;
  pendingRedemptionsCount: number;
  totalPointsThisMonth: number;
  lowStockRewards: Reward[];
  recentDeposits: Deposit[];
  weeklySeries: { label: string; weight: number }[];
};

// Label hari untuk grafik 7 hari terakhir (indeks = Date.getDay()).
const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createClient();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  // 7 hari terakhir termasuk hari ini.
  const startOfWindow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 6
  ).toISOString();

  const [
    monthlyDepositsRes,
    residentsRes,
    redemptionsRes,
    lowStockRes,
    weeklyDepositsRes,
    recentDeposits,
  ] = await Promise.all([
    // Setoran bulan ini: dipakai untuk total berat & total poin.
    supabase
      .from("deposits")
      .select("weight, points_earned")
      .gte("deposit_date", startOfMonth),
    supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("role", "resident")
      .eq("status", "active"),
    supabase
      .from("redemptions")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("rewards")
      .select("*")
      .eq("is_active", true)
      .lte("stock_quantity", 10)
      .order("stock_quantity"),
    supabase
      .from("deposits")
      .select("weight, deposit_date")
      .gte("deposit_date", startOfWindow),
    getDeposits(5),
  ]);

  if (monthlyDepositsRes.error) throw monthlyDepositsRes.error;
  if (residentsRes.error) throw residentsRes.error;
  if (redemptionsRes.error) throw redemptionsRes.error;
  if (lowStockRes.error) throw lowStockRes.error;
  if (weeklyDepositsRes.error) throw weeklyDepositsRes.error;

  const monthlyDeposits = monthlyDepositsRes.data ?? [];

  const totalWasteThisMonth = monthlyDeposits.reduce(
    (sum, d) => sum + (Number(d.weight) || 0),
    0
  );
  const totalPointsThisMonth = monthlyDeposits.reduce(
    (sum, d) => sum + (Number(d.points_earned) || 0),
    0
  );

  // Siapkan 7 keranjang harian (urut dari paling lama ke hari ini).
  const buckets: { key: string; label: string; weight: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
    const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
    buckets.push({ key, label: DAY_LABELS[day.getDay()], weight: 0 });
  }
  const bucketByKey = new Map(buckets.map((b) => [b.key, b]));

  for (const deposit of weeklyDepositsRes.data ?? []) {
    const date = new Date(deposit.deposit_date);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const bucket = bucketByKey.get(key);
    if (bucket) bucket.weight += Number(deposit.weight) || 0;
  }

  const weeklySeries = buckets.map(({ label, weight }) => ({ label, weight }));

  return {
    totalWasteThisMonth,
    activeResidentsCount: residentsRes.count ?? 0,
    pendingRedemptionsCount: redemptionsRes.count ?? 0,
    totalPointsThisMonth,
    lowStockRewards: (lowStockRes.data ?? []) as Reward[],
    recentDeposits,
    weeklySeries,
  };
}
