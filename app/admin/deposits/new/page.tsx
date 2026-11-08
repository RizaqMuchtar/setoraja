import { getCategories } from "@/lib/api/categories";
import NewDepositClient from "./new-deposit-client";

// Data kategori selalu diambil terbaru dari Supabase (bukan di-cache).
export const dynamic = "force-dynamic";

export default async function NewDepositPage() {
  const categories = (await getCategories()) ?? [];
  const activeCategories = categories
    .filter((category) => category.is_active)
    .map((category) => ({
      id: category.id,
      name: category.name,
      unit: category.unit,
      point_multiplier: category.point_multiplier,
    }));

  return <NewDepositClient categories={activeCategories} />;
}
