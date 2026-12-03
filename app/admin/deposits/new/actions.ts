"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/auth/session";
import { getResidents } from "@/lib/api/residents";
import { getCategories } from "@/lib/api/categories";
import { createDeposit } from "@/lib/api/deposits";

export type ResidentOption = {
  id: string;
  full_name: string;
  resident_code: string;
  total_points: number;
};

export type CreateDepositInput = {
  residentId: string;
  categoryId: string;
  weight: number;
};

// Pencarian warga untuk autocomplete, dibatasi maksimal 10 hasil.
export async function searchResidentsAction(query: string): Promise<ResidentOption[]> {
  const keyword = query.trim();
  if (!keyword) return [];

  const residents = (await getResidents(keyword)) ?? [];

  return residents.slice(0, 10).map((resident) => ({
    id: resident.id,
    full_name: resident.full_name,
    resident_code: resident.resident_code,
    total_points: resident.total_points,
  }));
}

// Cari warga dari hasil scan QR (exact match resident_code).
export async function getResidentByCodeAction(
  code: string
): Promise<ResidentOption | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const residents = (await getResidents(normalized)) ?? [];
  const match = residents.find(
    (resident) => resident.resident_code.toUpperCase() === normalized
  );
  if (!match) return null;

  return {
    id: match.id,
    full_name: match.full_name,
    resident_code: match.resident_code,
    total_points: match.total_points,
  };
}

export async function createDepositAction(input: CreateDepositInput) {
  const { residentId, categoryId, weight } = input;

  if (!residentId) {
    throw new Error("Warga wajib dipilih.");
  }
  if (!categoryId) {
    throw new Error("Kategori wajib dipilih.");
  }
  if (!Number.isFinite(weight) || weight <= 0) {
    throw new Error("Berat harus berupa angka lebih dari 0.");
  }

  const session = await verifySession();
  if (!session) {
    throw new Error("Sesi berakhir, silakan login ulang.");
  }

  // Ambil multiplier poin dari kategori terpilih.
  const categories = (await getCategories()) ?? [];
  const category = categories.find((item) => item.id === categoryId);
  if (!category) {
    throw new Error("Kategori tidak ditemukan.");
  }

  const pointsEarned = Math.round(weight * category.point_multiplier);

  await createDeposit({
    resident_id: residentId,
    officer_id: session.id,
    category_id: categoryId,
    weight,
    points_earned: pointsEarned,
  });

  revalidatePath("/admin/deposits");

  return { pointsEarned };
}
