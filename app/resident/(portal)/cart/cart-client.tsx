"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Minus,
  Plus,
  Trash2,
  Coins,
  ShoppingBag,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Ban,
} from "lucide-react";
import {
  cartRemoveAction,
  cartSetQuantityAction,
  checkoutAction,
} from "@/app/resident/actions";
import ConfirmModal from "@/components/ui/confirm-modal";
import type { CartLine } from "@/lib/api/cart";

export default function CartClient({
  lines,
  balance,
}: {
  lines: CartLine[];
  balance: number;
}) {
  const [items, setItems] = useState<CartLine[]>(lines);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const total = items.reduce((acc, i) => acc + i.pointCost * i.quantity, 0);
  const remaining = balance - total;
  const insufficient = total > balance;
  const hasUnavailable = items.some((i) => !i.isActive);
  const canCheckout =
    items.length > 0 && !insufficient && !hasUnavailable && !isPending;

  const removeItem = (rewardId: string) => {
    setError("");
    const snapshot = items;
    setItems((prev) => prev.filter((i) => i.rewardId !== rewardId));

    startTransition(async () => {
      const result = await cartRemoveAction(rewardId);
      if (!result.ok) {
        setItems(snapshot);
        setError(result.message);
      }
    });
  };

  const changeQuantity = (item: CartLine, delta: number) => {
    const next = item.quantity + delta;
    if (next <= 0) {
      removeItem(item.rewardId);
      return;
    }
    if (next > item.stock) return;

    setError("");
    const snapshot = items;
    setItems((prev) =>
      prev.map((i) =>
        i.rewardId === item.rewardId ? { ...i, quantity: next } : i
      )
    );

    startTransition(async () => {
      const result = await cartSetQuantityAction(item.rewardId, next);

      if (!result.ok) {
        setItems(snapshot);
        setError(result.message);
        return;
      }

      // Server bisa memotong jumlah sesuai stok terbaru.
      if (typeof result.quantity === "number" && result.quantity !== next) {
        const finalQty = result.quantity;
        setItems((prev) =>
          prev.map((i) =>
            i.rewardId === item.rewardId ? { ...i, quantity: finalQty } : i
          )
        );
        setError(result.message);
      }
    });
  };

  const handleCheckout = () => {
    setError("");
    setConfirmOpen(true);
  };

  const confirmCheckout = () => {
    startTransition(async () => {
      const result = await checkoutAction();
      if (result.ok) {
        setConfirmOpen(false);
        setItems([]);
        setSuccess(result.message);
      } else {
        setConfirmOpen(false);
        setError(result.message);
      }
    });
  };

  if (success) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center px-8 text-center">
        <CheckCircle2 size={64} className="text-green-600" />
        <h2 className="mt-4 text-lg font-bold text-gray-900">
          Penukaran Berhasil!
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          {success} Silakan ambil barang di pos RW06.
        </p>
        <div className="mt-6 w-full space-y-3">
          <Link
            href="/resident/history"
            className="flex w-full items-center justify-center rounded-xl bg-green-600 py-3 text-sm font-semibold text-white hover:bg-green-700"
          >
            Lihat Riwayat Tukar
          </Link>
          <Link
            href="/resident/rewards"
            className="flex w-full items-center justify-center rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <Link href="/resident/rewards" className="text-gray-500">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-base font-bold text-gray-900">Keranjang Tukar</h1>
      </header>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-20 text-center">
          <ShoppingBag size={56} className="text-gray-300" />
          <p className="mt-4 text-sm text-gray-500">Keranjang masih kosong.</p>
          <Link
            href="/resident/rewards"
            className="mt-4 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
          >
            Lihat Katalog
          </Link>
        </div>
      ) : (
        <>
          <div className="flex-1 space-y-3 p-4">
            {items.map((item) => (
              <div
                key={item.rewardId}
                className="rounded-xl border border-gray-100 bg-white p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-50 text-gray-300">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.itemName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ShoppingBag size={20} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {item.itemName}
                    </p>
                    <p className="text-xs font-bold text-green-700">
                      {Number(item.pointCost).toLocaleString("id-ID")} Poin
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => changeQuantity(item, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-5 text-center text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item, 1)}
                      disabled={item.quantity >= item.stock}
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.rewardId)}
                    className="text-gray-300 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {!item.isActive && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-red-600">
                    <Ban size={12} /> Hadiah sudah tidak tersedia, harap hapus.
                  </p>
                )}
                {item.isActive && item.stock < item.quantity && (
                  <p className="mt-2 text-[11px] font-medium text-amber-600">
                    Sisa stok hanya {item.stock}. Kurangi jumlah dulu.
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="sticky bottom-0 border-t border-gray-100 bg-white p-4">
            {error && (
              <div className="mb-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">
                Saldo: {Number(balance).toLocaleString("id-ID")} Poin
              </span>
              <div className="flex items-center gap-1 font-bold text-gray-900">
                <Coins size={16} className="text-amber-500" />
                {Number(total).toLocaleString("id-ID")} Poin
              </div>
            </div>

            {insufficient && (
              <p className="mt-2 text-xs font-medium text-red-600">
                Poin tidak mencukupi.
              </p>
            )}

            <button
              type="button"
              onClick={handleCheckout}
              disabled={!canCheckout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Konfirmasi Penukaran
            </button>
          </div>
        </>
      )}

      <ConfirmModal
        isOpen={confirmOpen}
        title="Konfirmasi Penukaran"
        confirmLabel="Ya, Tukar Sekarang"
        variant="success"
        isPending={isPending}
        onConfirm={confirmCheckout}
        onCancel={() => setConfirmOpen(false)}
        message={
          <div className="space-y-2 text-left">
            <p className="text-gray-500">
              Pastikan rincian poin di bawah sudah benar sebelum menukar.
            </p>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Poin saat ini</span>
              <span className="font-semibold text-gray-900">
                {Number(balance).toLocaleString("id-ID")} Poin
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Total ditukar</span>
              <span className="font-semibold text-amber-600">
                -{Number(total).toLocaleString("id-ID")} Poin
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-gray-100 pt-2">
              <span className="text-gray-500">Poin setelah ditukar</span>
              <span className="font-bold text-green-700">
                {Number(remaining).toLocaleString("id-ID")} Poin
              </span>
            </div>
          </div>
        }
      />
    </div>
  );
}
