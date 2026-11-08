"use server";

import { revalidatePath } from "next/cache";
import { getResidentSession } from "@/lib/auth/resident-session";
import {
  redeemReward,
  updateResidentPassword,
  updateResidentProfile,
} from "@/lib/api/resident-portal";
import {
  clearCart,
  getCart,
  removeCartItem,
  setCartQuantity,
} from "@/lib/api/cart";
import { hashPassword } from "@/lib/auth/password";

export type ActionResult = { ok: boolean; message: string };
export type CartActionResult = ActionResult & { quantity?: number };

function revalidateCart() {
  revalidatePath("/resident/rewards");
  revalidatePath("/resident/cart");
}

/**
 * Ubah jumlah item di keranjang. `quantity` adalah jumlah AKHIR yang diinginkan
 * (bukan delta) supaya idempotent dan aman untuk optimistic UI.
 */
export async function cartSetQuantityAction(
  rewardId: string,
  quantity: number
): Promise<CartActionResult> {
  const session = await getResidentSession();
  if (!session) return { ok: false, message: "Sesi berakhir. Silakan masuk lagi." };

  try {
    const result = await setCartQuantity(session.id, rewardId, quantity);
    revalidateCart();
    return {
      ok: result.ok,
      message: result.message,
      quantity: result.quantity,
    };
  } catch (error) {
    console.error("cart set quantity error:", error);
    return { ok: false, message: "Gagal memperbarui keranjang." };
  }
}

export async function cartRemoveAction(rewardId: string): Promise<ActionResult> {
  const session = await getResidentSession();
  if (!session) return { ok: false, message: "Sesi berakhir. Silakan masuk lagi." };

  try {
    await removeCartItem(session.id, rewardId);
    revalidateCart();
    return { ok: true, message: "Item dihapus dari keranjang." };
  } catch (error) {
    console.error("cart remove error:", error);
    return { ok: false, message: "Gagal menghapus item." };
  }
}

/**
 * Checkout keranjang lewat RPC atomik `redeem_reward`.
 * Isi keranjang dibaca di server (bukan dikirim client) sebagai sumber kebenaran.
 */
export async function checkoutAction(): Promise<ActionResult> {
  const session = await getResidentSession();
  if (!session) return { ok: false, message: "Sesi berakhir. Silakan masuk lagi." };

  try {
    const cart = await getCart(session.id);
    if (cart.length === 0) {
      return { ok: false, message: "Keranjang masih kosong." };
    }

    const unavailable = cart.find((item) => !item.isActive);
    if (unavailable) {
      return {
        ok: false,
        message: `${unavailable.itemName} sudah tidak tersedia. Hapus dulu dari keranjang.`,
      };
    }

    const result = await redeemReward(
      session.id,
      cart.map((i) => ({ reward_id: i.rewardId, quantity: i.quantity }))
    );

    if (!result?.ok) {
      return { ok: false, message: result?.message ?? "Penukaran gagal." };
    }

    await clearCart(session.id);

    revalidatePath("/resident/home");
    revalidatePath("/resident/history");
    revalidateCart();
    return { ok: true, message: result.message || "Penukaran berhasil diajukan." };
  } catch (error) {
    console.error("checkout error:", error);
    const code = (error as { code?: string })?.code;
    if (code === "PGRST202") {
      return {
        ok: false,
        message:
          "Fitur penukaran belum aktif. Jalankan SQL redeem_reward di Supabase.",
      };
    }
    return { ok: false, message: "Terjadi kesalahan saat memproses penukaran." };
  }
}

export async function updateProfileAction(input: {
  fullName: string;
  address: string;
}): Promise<ActionResult> {
  const session = await getResidentSession();
  if (!session) return { ok: false, message: "Sesi berakhir. Silakan masuk lagi." };

  const fullName = input.fullName?.trim();
  const address = input.address?.trim();
  if (!fullName || !address) {
    return { ok: false, message: "Nama lengkap dan alamat wajib diisi." };
  }

  try {
    await updateResidentProfile(session.id, { fullName, address });
    revalidatePath("/resident/profile");
    revalidatePath("/resident/home");
    return { ok: true, message: "Data diri berhasil diperbarui." };
  } catch (error) {
    console.error("update profile error:", error);
    return { ok: false, message: "Gagal memperbarui data diri." };
  }
}

export async function changePasswordAction(input: {
  password: string;
}): Promise<ActionResult> {
  const session = await getResidentSession();
  if (!session) return { ok: false, message: "Sesi berakhir. Silakan masuk lagi." };

  const password = input.password ?? "";
  if (password.length < 6) {
    return { ok: false, message: "Kata sandi minimal 6 karakter." };
  }

  try {
    await updateResidentPassword(session.id, hashPassword(password));
    return { ok: true, message: "Kata sandi berhasil diganti." };
  } catch (error) {
    console.error("change password error:", error);
    return { ok: false, message: "Gagal mengganti kata sandi." };
  }
}
