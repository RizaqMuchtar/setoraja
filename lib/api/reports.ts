import { createClient } from "@/lib/supabase/server";

export type CategoryReport = {
  categoryId: string;
  name: string;
  unit: string;
  weight: number;
  points: number;
  count: number;
};

export type Report = {
  month: string;
  totalDeposits: number;
  totalWeight: number;
  totalPointsDistributed: number;
  uniqueResidents: number;
  byCategory: CategoryReport[];
};

type DepositRow = {
  resident_id: string;
  category_id: string;
  weight: number;
  points_earned: number;
  category?: { name: string; unit: string } | null;
};

/**
 * Ambil rekap laporan setoran untuk satu bulan.
 * `month` harus berformat `YYYY-MM`.
 */
export async function getReport(month: string): Promise<Report> {
  const supabase = await createClient();

  // Tanggal 1 bulan berjalan dan tanggal 1 bulan berikutnya (ISO string).
  const [yearStr, monthStr] = month.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;

  const startDate = new Date(Date.UTC(year, monthIndex, 1)).toISOString();
  const endDate = new Date(Date.UTC(year, monthIndex + 1, 1)).toISOString();

  const { data: deposits, error } = await supabase
    .from("deposits")
    .select(`
      *,
      resident:users!deposits_resident_id_fkey(full_name, resident_code),
      category:waste_categories!deposits_category_id_fkey(name, unit)
    `)
    .gte("deposit_date", startDate)
    .lt("deposit_date", endDate);

  if (error) throw error;

  const { data: categories, error: categoriesError } = await supabase
    .from("waste_categories")
    .select("id, name, unit");

  if (categoriesError) throw categoriesError;

  // Peta kategori untuk fallback nama/satuan bila relasi tidak tersedia.
  const categoryMap = new Map<string, { name: string; unit: string }>();
  for (const category of categories ?? []) {
    categoryMap.set(category.id, { name: category.name, unit: category.unit });
  }

  const rows = (deposits ?? []) as unknown as DepositRow[];

  const grouped = new Map<string, CategoryReport>();
  const residents = new Set<string>();
  let totalWeight = 0;
  let totalPointsDistributed = 0;

  // Agregasi dilakukan di JavaScript, bukan via RPC/SQL.
  for (const row of rows) {
    residents.add(row.resident_id);

    const weight = Number(row.weight) || 0;
    const points = Number(row.points_earned) || 0;
    totalWeight += weight;
    totalPointsDistributed += points;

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
  }

  const byCategory = Array.from(grouped.values()).sort((a, b) => b.weight - a.weight);

  return {
    month,
    totalDeposits: rows.length,
    totalWeight,
    totalPointsDistributed,
    uniqueResidents: residents.size,
    byCategory,
  };
}
