"use server";

import { revalidatePath } from "next/cache";
import {
  createReward,
  updateReward,
  deleteReward,
} from "@/lib/api/rewards";

export type RewardInput = {
  item_name: string;
  point_cost: number;
  stock_quantity: number;
  supplier: string | null;
  image_url: string | null;
  is_active: boolean;
};

function validate(input: RewardInput) {
  if (!input.item_name || !input.item_name.trim()) {
    throw new Error("Nama barang wajib diisi.");
  }
  if (!Number.isFinite(input.point_cost) || input.point_cost <= 0) {
    throw new Error("Harga poin harus berupa angka lebih dari 0.");
  }
  if (!Number.isFinite(input.stock_quantity) || input.stock_quantity < 0) {
    throw new Error("Stok harus berupa angka >= 0.");
  }
}

export async function createRewardAction(input: RewardInput) {
  validate(input);
  await createReward({
    item_name: input.item_name.trim(),
    point_cost: input.point_cost,
    stock_quantity: input.stock_quantity,
    supplier: input.supplier?.trim() || null,
    image_url: input.image_url?.trim() || null,
    is_active: input.is_active,
  });
  revalidatePath("/admin/rewards");
}

export async function updateRewardAction(id: string, input: RewardInput) {
  if (!id) throw new Error("ID hadiah tidak valid.");
  validate(input);
  await updateReward(id, {
    item_name: input.item_name.trim(),
    point_cost: input.point_cost,
    stock_quantity: input.stock_quantity,
    supplier: input.supplier?.trim() || null,
    image_url: input.image_url?.trim() || null,
    is_active: input.is_active,
  });
  revalidatePath("/admin/rewards");
}

export async function deleteRewardAction(id: string) {
  if (!id) throw new Error("ID hadiah tidak valid.");
  await deleteReward(id);
  revalidatePath("/admin/rewards");
}
