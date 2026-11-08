import { createClient } from "@/lib/supabase/server";

/**
 * Satu baris keranjang, sudah digabung dengan data hadiah yang fresh dari DB.
 * Harga & stok tidak disimpan di cart supaya tidak pernah basi.
 */
export type CartLine = {
  rewardId: string;
  itemName: string;
  pointCost: number;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
  quantity: number;
};

type CartRewardRef = {
  id: string;
  item_name: string;
  point_cost: number;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
};

export async function getCart(residentId: string): Promise<CartLine[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cart_items")
    .select(
      `quantity,
       reward:rewards(id, item_name, point_cost, stock_quantity, image_url, is_active)`
    )
    .eq("resident_id", residentId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  const rows = (data ?? []) as unknown as {
    quantity: number;
    reward: CartRewardRef | null;
  }[];

  return rows
    .map((row) => {
      const reward = row.reward;
      if (!reward) return null;
      return {
        rewardId: reward.id,
        itemName: reward.item_name,
        pointCost: reward.point_cost,
        stock: reward.stock_quantity,
        imageUrl: reward.image_url,
        isActive: reward.is_active,
        quantity: row.quantity,
      } satisfies CartLine;
    })
    .filter((line): line is CartLine => line !== null);
}

/**
 * Menyimpan jumlah akhir (bukan "tambah 1") supaya idempotent:
 * tap cepat berkali-kali tidak membuat angka lompat.
 * Jumlah otomatis dipotong sesuai sisa stok.
 */
export async function setCartQuantity(
  residentId: string,
  rewardId: string,
  quantity: number
): Promise<{ ok: boolean; message: string; quantity?: number }> {
  const supabase = await createClient();

  if (quantity <= 0) {
    await removeCartItem(residentId, rewardId);
    return { ok: true, message: "Item dihapus dari keranjang.", quantity: 0 };
  }

  const { data: reward, error: rewardError } = await supabase
    .from("rewards")
    .select("id, stock_quantity, is_active")
    .eq("id", rewardId)
    .maybeSingle();

  if (rewardError) throw rewardError;
  if (!reward) return { ok: false, message: "Hadiah tidak ditemukan." };
  if (!reward.is_active) {
    return { ok: false, message: "Hadiah sudah tidak tersedia." };
  }
  if (reward.stock_quantity <= 0) {
    return { ok: false, message: "Stok hadiah habis." };
  }

  const finalQty = Math.min(quantity, reward.stock_quantity);

  const { error } = await supabase.from("cart_items").upsert(
    {
      resident_id: residentId,
      reward_id: rewardId,
      quantity: finalQty,
    },
    { onConflict: "resident_id,reward_id" }
  );

  if (error) throw error;

  if (finalQty < quantity) {
    return {
      ok: true,
      message: `Jumlah disesuaikan dengan sisa stok (${finalQty}).`,
      quantity: finalQty,
    };
  }

  return { ok: true, message: "Keranjang diperbarui.", quantity: finalQty };
}

export async function removeCartItem(residentId: string, rewardId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("cart_items")
    .delete()
    .eq("resident_id", residentId)
    .eq("reward_id", rewardId);

  if (error) throw error;
}

export async function clearCart(residentId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("cart_items")
    .delete()
    .eq("resident_id", residentId);

  if (error) throw error;
}
