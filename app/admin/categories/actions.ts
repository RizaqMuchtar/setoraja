"use server";

import { revalidatePath } from "next/cache";
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "@/lib/api/categories";

export type CategoryInput = {
  name: string;
  unit: string;
  point_multiplier: number;
  is_active: boolean;
};

function validate(input: CategoryInput) {
  if (!input.name || !input.name.trim()) {
    throw new Error("Nama kategori wajib diisi.");
  }
  if (!Number.isFinite(input.point_multiplier) || input.point_multiplier < 0) {
    throw new Error("Poin per satuan harus berupa angka >= 0.");
  }
}

export async function createCategoryAction(input: CategoryInput) {
  validate(input);
  await createCategory({
    name: input.name.trim(),
    unit: input.unit,
    point_multiplier: input.point_multiplier,
    is_active: input.is_active,
  });
  revalidatePath("/admin/categories");
}

export async function updateCategoryAction(id: string, input: CategoryInput) {
  validate(input);
  await updateCategory(id, {
    name: input.name.trim(),
    unit: input.unit,
    point_multiplier: input.point_multiplier,
    is_active: input.is_active,
  });
  revalidatePath("/admin/categories");
}

export async function deleteCategoryAction(id: string) {
  await deleteCategory(id);
  revalidatePath("/admin/categories");
}
