"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import {
  createReward,
  updateReward,
  deleteReward,
  getRewardById,
} from "@/lib/api/rewards";

const BUCKET = "reward-images";
const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2MB

type RewardFields = {
  item_name: string;
  point_cost: number;
  stock_quantity: number;
  supplier: string | null;
  is_active: boolean;
};

function parseForm(formData: FormData): RewardFields {
  return {
    item_name: String(formData.get("item_name") ?? ""),
    point_cost: Number(formData.get("point_cost")),
    stock_quantity: Number(formData.get("stock_quantity")),
    supplier: String(formData.get("supplier") ?? "").trim() || null,
    is_active: formData.get("is_active") === "true",
  };
}

function validate(input: RewardFields) {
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

// Ambil path objek dari URL publik Supabase Storage.
function pathFromPublicUrl(url: string | null): string | null {
  if (!url) return null;
  const marker = `/object/public/${BUCKET}/`;
  const index = url.indexOf(marker);
  return index === -1 ? null : url.slice(index + marker.length);
}

async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar.");
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Ukuran gambar maksimal 2MB.");
  }

  const supabase = await createClient();
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
  const path = `rewards/${randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function removeImage(url: string | null) {
  const path = pathFromPublicUrl(url);
  if (!path) return;
  const supabase = await createClient();
  await supabase.storage.from(BUCKET).remove([path]);
}

export async function createRewardAction(formData: FormData) {
  const fields = parseForm(formData);
  validate(fields);

  const file = formData.get("image");
  let imageUrl: string | null = null;
  if (file instanceof File && file.size > 0) {
    imageUrl = await uploadImage(file);
  }

  await createReward({ ...fields, image_url: imageUrl });
  revalidatePath("/admin/rewards");
}

export async function updateRewardAction(id: string, formData: FormData) {
  if (!id) throw new Error("ID hadiah tidak valid.");
  const fields = parseForm(formData);
  validate(fields);

  const current = await getRewardById(id);
  const file = formData.get("image");

  let imageUrl = current.image_url;
  if (file instanceof File && file.size > 0) {
    imageUrl = await uploadImage(file);
    // Hapus gambar lama setelah upload baru berhasil.
    await removeImage(current.image_url);
  }

  await updateReward(id, { ...fields, image_url: imageUrl });
  revalidatePath("/admin/rewards");
}

export async function deleteRewardAction(id: string) {
  if (!id) throw new Error("ID hadiah tidak valid.");
  await deleteReward(id);
  revalidatePath("/admin/rewards");
}
