"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Coins,
  Plus,
  Check,
  AlertCircle,
} from "lucide-react";
import { cartSetQuantityAction } from "@/app/resident/actions";
import type { RewardItem } from "@/lib/api/resident-portal";
import type { CartLine } from "@/lib/api/cart";

const DEFAULT_REWARD_IMAGE = "/BankSampahLogoJosJis.png";

export default function RewardsClient({
  rewards,
  balance,
  initialCart,
}: {
  rewards: RewardItem[];
  balance: number;
  initialCart: CartLine[];
}) {
  // Jumlah item per hadiah. Seeded dari server, lalu dioptimistically diperbarui.
  const [lines, setLines] = useState<Record<string, number>>(() =>
    Object.fromEntries(initialCart.map((line) => [line.rewardId, line.quantity]))
  );
  const [addedId, setAddedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => new Set(prev).add(id));
  };

  const count = Object.values(lines).reduce((acc, qty) => acc + qty, 0);

  const handleAdd = (reward: RewardItem) => {
    const prev = lines[reward.id] ?? 0;
    const desired = Math.min(prev + 1, reward.stock_quantity);
    if (desired === prev) return;

    setError("");
    setAddedId(reward.id);
    setLines((state) => ({ ...state, [reward.id]: desired }));

    startTransition(async () => {
      const result = await cartSetQuantityAction(reward.id, desired);

      if (!result.ok) {
        // Gagal di server: kembalikan angka ke keadaan semula.
        setLines((state) => ({ ...state, [reward.id]: prev }));
        setError(result.message);
        return;
      }

      // Server bisa memotong jumlah sesuai stok.
      if (typeof result.quantity === "number" && result.quantity !== desired) {
        const finalQty = result.quantity;
        setLines((state) => ({ ...state, [reward.id]: finalQty }));
        setError(result.message);
      }

      setTimeout(() => {
        setAddedId((current) => (current === reward.id ? null : current));
      }, 1400);
    });
  };

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3">
        <h1 className="text-base font-bold text-gray-900">Katalog Hadiah</h1>
        <Link href="/resident/cart" className="relative text-gray-600">
          <ShoppingCart size={22} />
          {count > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-green-600 px-1 text-[10px] font-bold text-white">
              {count}
            </span>
          )}
        </Link>
      </header>

      <div className="sticky top-[57px] z-10 flex items-center gap-2 bg-green-50 px-4 py-2.5 text-sm text-green-800">
        <Coins size={16} className="text-amber-500" />
        Saldo Anda:{" "}
        <span className="font-bold">
          {Number(balance).toLocaleString("id-ID")} Poin
        </span>
      </div>

      <div className="p-4">
        {error && (
          <div className="mb-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {rewards.length === 0 ? (
          <p className="py-16 text-center text-sm text-gray-400">
            Belum ada hadiah tersedia.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {rewards.map((reward) => {
              const qty = lines[reward.id] ?? 0;
              const outOfStock = reward.stock_quantity <= 0;
              const atMax = qty >= reward.stock_quantity;
              const remaining = Math.max(reward.stock_quantity - qty, 0);
              const isAdded = addedId === reward.id;
              const imgSrc =
                reward.image_url && !failedImages.has(reward.id)
                  ? reward.image_url
                  : DEFAULT_REWARD_IMAGE;
              const isDefaultImage = imgSrc === DEFAULT_REWARD_IMAGE;
              return (
                <div
                  key={reward.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
                >
                  <div className="flex h-28 items-center justify-center bg-gray-50 text-gray-300">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc}
                      alt={reward.item_name}
                      onError={() => markImageFailed(reward.id)}
                      className={`h-full w-full ${isDefaultImage ? "object-contain p-2" : "object-cover"}`}
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-3">
                    <p className="line-clamp-2 text-sm font-semibold text-gray-900">
                      {reward.item_name}
                    </p>
                    <p className="mt-1 text-xs font-bold text-green-700">
                      {Number(reward.point_cost).toLocaleString("id-ID")} Poin
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      Sisa stok: {remaining}
                    </p>

                    {qty > 0 && (
                      <p className="mt-1 text-[11px] font-medium text-green-700">
                        Di keranjang: {qty}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={outOfStock || atMax}
                      onClick={() => handleAdd(reward)}
                      className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-green-600 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
                    >
                      {outOfStock ? (
                        "Stok Habis"
                      ) : atMax ? (
                        "Stok Maks"
                      ) : isAdded ? (
                        <>
                          <Check size={14} /> Ditambahkan
                        </>
                      ) : (
                        <>
                          <Plus size={14} /> Keranjang
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
