import { getCategories } from "@/lib/api/categories";
import CategoriesClient from "./categories-client";

// Data selalu diambil terbaru dari Supabase (bukan di-cache).
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const categories = (await getCategories()) ?? [];

  return <CategoriesClient initialCategories={categories} />;
}
