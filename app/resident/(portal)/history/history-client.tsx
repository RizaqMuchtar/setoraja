"use client";

import { useState } from "react";
import { Recycle, ShoppingBag, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import ReceiptModal, {
  type ReceiptData,
} from "@/components/receipt/redemption-receipt";
import type {
  ResidentDeposit,
  ResidentTransaction,
} from "@/lib/api/resident-portal";

const STATUS_LABEL: Record<ResidentTransaction["status"], string> = {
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
  transactions,
  resident,
}: {
  deposits: ResidentDeposit[];
  transactions: ResidentTransaction[];
  resident: { full_name: string; resident_code: string };
}) {
  const [tab, setTab] = useState<"setor" | "tukar">("setor");
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);

  const openReceipt = (tx: ResidentTransaction) => {
    setReceiptData({
      receipt_number: tx.receipt_number,
      transaction_date: tx.transaction_date,
      resident,
      items: (tx.items ?? []).map((it) => ({
        item_name: it.reward?.item_name ?? "-",
        quantity: it.quantity,
        points_spent: it.points_spent,
      })),
      total_points: tx.total_points,
      remaining_balance: tx.balance_after,
      status: tx.status,
    });
  };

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
          (transactions.length === 0 ? (
            <EmptyState text="Belum ada riwayat tukar." />
          ) : (
            transactions.map((tx) => (
              <div
                key={tx.id}
                className="rounded-xl border border-gray-100 bg-white p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <ShoppingBag size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {(tx.items ?? [])
                        .map((it) => it.reward?.item_name ?? "Hadiah")
                        .join(", ")}
                    </p>
                    <p className="text-xs text-gray-400">
                      {formatDate(tx.transaction_date)} · {STATUS_LABEL[tx.status]}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-red-600">
                    -{Number(tx.total_points).toLocaleString("id-ID")}
                  </span>
                </div>
                <button
                  onClick={() => openReceipt(tx)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-green-200 bg-green-50 py-2 text-xs font-semibold text-green-700 hover:bg-green-100"
                >
                  <Receipt size={14} />
                  Lihat Struk
                </button>
              </div>
            ))
          ))}
      </div>

      <ReceiptModal
        data={receiptData}
        isOpen={receiptData !== null}
        onClose={() => setReceiptData(null)}
      />
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="py-16 text-center text-sm text-gray-400">{text}</p>;
}
