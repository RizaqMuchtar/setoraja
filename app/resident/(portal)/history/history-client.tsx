"use client";

import { useState } from "react";
import { Recycle, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  ResidentDeposit,
  ResidentRedemption,
} from "@/lib/api/resident-portal";

const STATUS_LABEL: Record<ResidentRedemption["status"], string> = {
  pending: "Menunggu Diambil",
  completed: "Sudah Diambil",
  canceled: "Dibatalkan",
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

export default function HistoryClient({
  deposits,
  redemptions,
}: {
  deposits: ResidentDeposit[];
  redemptions: ResidentRedemption[];
}) {
  const [tab, setTab] = useState<"setor" | "tukar">("setor");

  return (
    <div className="min-h-full">
      <header className="border-b border-gray-100 px-4 py-3">
        <h1 className="text-base font-bold text-gray-900">Riwayat Transaksi</h1>
      </header>

      <div className="flex gap-2 p-4 pb-2">
        {(
          [
            { key: "setor", label: "Riwayat Setor" },
            { key: "tukar", label: "Riwayat Tukar" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "flex-1 rounded-lg py-2 text-sm font-medium transition-colors",
              tab === t.key
                ? "bg-green-600 text-white"
                : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-3 p-4">
        {tab === "setor" &&
          (deposits.length === 0 ? (
            <EmptyState text="Belum ada riwayat setor." />
          ) : (
            deposits.map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                  <Recycle size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    {d.category?.name ?? "Sampah"} - {d.weight}{" "}
                    {d.category?.unit ?? "kg"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatDate(d.deposit_date)}
                  </p>
                </div>
                <span className="text-sm font-bold text-green-700">
                  +{Number(d.points_earned).toLocaleString("id-ID")}
                </span>
              </div>
            ))
          ))}

        {tab === "tukar" &&
          (redemptions.length === 0 ? (
            <EmptyState text="Belum ada riwayat tukar." />
          ) : (
            redemptions.map((r) => (
              <div
                key={r.id}
                className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <ShoppingBag size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    Tukar {r.reward?.item_name ?? "Hadiah"}
                    {r.quantity > 1 ? ` x${r.quantity}` : ""}
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatDate(r.redemption_date)} · {STATUS_LABEL[r.status]}
                  </p>
                </div>
                <span className="text-sm font-bold text-red-600">
                  -{Number(r.points_spent).toLocaleString("id-ID")}
                </span>
              </div>
            ))
          ))}
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="py-16 text-center text-sm text-gray-400">{text}</p>;
}
