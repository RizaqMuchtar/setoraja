import { createClient } from "@/lib/supabase/server";

export type PeriodType = "month" | "quarter" | "year";

export type ReportFilter = {
  periodType: PeriodType;
  year: number;
  month?: number;    // 1-12
  quarter?: number;  // 1-4
  categoryIds?: string[];
};

export type CategoryReport = {
  categoryId: string;
  name: string;
  unit: string;
  weight: number;
  points: number;
  count: number;
};

export type DepositDetail = {
  id: string;
  date: string;
  residentCode: string;
  residentName: string;
  categoryName: string;
  weight: number;
  unit: string;
  points: number;
};

export type Report = {
  filter: ReportFilter;
  totalDeposits: number;
  totalWeight: number;
  totalPointsDistributed: number;
  uniqueResidents: number;
  byCategory: CategoryReport[];
  details: DepositDetail[];
};

export type RedemptionReport = {
  filter: ReportFilter;
  status?: string;
  totalRedemptions: number;
  totalPointsSpent: number;
  uniqueResidents: number;
  byReward: {
    rewardId: string;
    name: string;
    quantity: number;
    points: number;
    count: number;
  }[];
  details: {
    id: string;
    date: string;
    residentCode: string;
    residentName: string;
    rewardName: string;
    quantity: number;
    points: number;
    status: string;
  }[];
};

function getDateRange(filter: ReportFilter) {
  let startDate: Date;
  let endDate: Date;

  const { periodType, year, month, quarter } = filter;

  if (periodType === "month") {
    startDate = new Date(Date.UTC(year, (month || 1) - 1, 1));
    endDate = new Date(Date.UTC(year, (month || 1), 1));
  } else if (periodType === "quarter") {
    const q = quarter || 1;
    startDate = new Date(Date.UTC(year, (q - 1) * 3, 1));
    endDate = new Date(Date.UTC(year, q * 3, 1));
  } else {
    // year
    startDate = new Date(Date.UTC(year, 0, 1));
    endDate = new Date(Date.UTC(year + 1, 0, 1));
  }

  return { 
    start: startDate.toISOString(), 
    end: endDate.toISOString() 
  };
}

/**
 * Ambil rekap laporan setoran dengan filter periode dan kategori.
 */
export async function getReport(filter: ReportFilter): Promise<Report> {
  const supabase = await createClient();
  const { start, end } = getDateRange(filter);

  let query = supabase
    .from("deposits")
    .select(`
      id,
      deposit_date,
      weight,
      points_earned,
      resident_id,
      category_id,
      resident:users!deposits_resident_id_fkey(full_name, resident_code),
      category:waste_categories!deposits_category_id_fkey(name, unit)
    `)
    .gte("deposit_date", start)
    .lt("deposit_date", end);

  if (filter.categoryIds && filter.categoryIds.length > 0) {
    query = query.in("category_id", filter.categoryIds);
  }

  const { data: deposits, error } = await query;
  if (error) throw error;

  const { data: categories, error: categoriesError } = await supabase
    .from("waste_categories")
    .select("id, name, unit");

  if (categoriesError) throw categoriesError;

  const categoryMap = new Map<string, { name: string; unit: string }>();
  for (const category of categories ?? []) {
    categoryMap.set(category.id, { name: category.name, unit: category.unit });
  }

  const grouped = new Map<string, CategoryReport>();
  const residents = new Set<string>();
  let totalWeight = 0;
  let totalPointsDistributed = 0;
  const details: DepositDetail[] = [];

  for (const row of (deposits ?? []) as any[]) {
    residents.add(row.resident_id);

    const weight = Number(row.weight) || 0;
    const points = Number(row.points_earned) || 0;
    totalWeight += weight;
    totalPointsDistributed += points;

    // For table summary
    const existing = grouped.get(row.category_id);
    if (existing) {
      existing.weight += weight;
      existing.points += points;
      existing.count += 1;
    } else {
      const info = row.category ?? categoryMap.get(row.category_id) ?? null;
      grouped.set(row.category_id, {
        categoryId: row.category_id,
        name: info?.name ?? "Tidak diketahui",
        unit: info?.unit ?? "-",
        weight,
        points,
        count: 1,
      });
    }

    // For transaction details (CSV)
    details.push({
      id: row.id,
      date: row.deposit_date,
      residentCode: row.resident?.resident_code ?? "-",
      residentName: row.resident?.full_name ?? "Warga Terhapus",
      categoryName: row.category?.name ?? "Kategori Terhapus",
      weight,
      unit: row.category?.unit ?? "-",
      points,
    });
  }

  const byCategory = Array.from(grouped.values()).sort((a, b) => b.weight - a.weight);

  return {
    filter,
    totalDeposits: deposits?.length ?? 0,
    totalWeight,
    totalPointsDistributed,
    uniqueResidents: residents.size,
    byCategory,
    details,
  };
}

/**
 * Ambil rekap laporan penukaran hadiah dengan filter periode dan status.
 */
export async function getRedemptionsReport(
  filter: ReportFilter, 
  status?: string
): Promise<RedemptionReport> {
  const supabase = await createClient();
  const { start, end } = getDateRange(filter);

  let query = supabase
    .from("redemptions")
    .select(`
      id,
      redemption_date,
      quantity,
      points_spent,
      status,
      resident_id,
      reward_id,
      resident:users!redemptions_resident_id_fkey(full_name, resident_code),
      reward:rewards!redemptions_reward_id_fkey(item_name)
    `)
    .gte("redemption_date", start)
    .lt("redemption_date", end);

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data: redemptions, error } = await query;
  if (error) throw error;

  const grouped = new Map<string, RedemptionReport['byReward'][0]>();
  const residents = new Set<string>();
  let totalPointsSpent = 0;
  const details: RedemptionReport['details'] = [];

  for (const row of (redemptions ?? []) as any[]) {
    residents.add(row.resident_id);

    const qty = Number(row.quantity) || 0;
    const points = Number(row.points_spent) || 0;
    totalPointsSpent += points;

    const existing = grouped.get(row.reward_id);
    if (existing) {
      existing.quantity += qty;
      existing.points += points;
      existing.count += 1;
    } else {
      grouped.set(row.reward_id, {
        rewardId: row.reward_id,
        name: row.reward?.item_name ?? "Hadiah Terhapus",
        quantity: qty,
        points: points,
        count: 1,
      });
    }

    details.push({
      id: row.id,
      date: row.redemption_date,
      residentCode: row.resident?.resident_code ?? "-",
      residentName: row.resident?.full_name ?? "Warga Terhapus",
      rewardName: row.reward?.item_name ?? "Hadiah Terhapus",
      quantity: qty,
      points,
      status: row.status,
    });
  }

  return {
    filter,
    status,
    totalRedemptions: redemptions?.length ?? 0,
    totalPointsSpent,
    uniqueResidents: residents.size,
    byReward: Array.from(grouped.values()).sort((a, b) => b.quantity - a.quantity),
    details,
  };
}
