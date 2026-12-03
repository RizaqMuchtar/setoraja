"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  User,
  Gift,
  Zap,
  Loader2,
  Printer,
} from "lucide-react";
import ConfirmModal from "@/components/ui/confirm-modal";
import ReceiptModal, {
  printReceipt,
  type ReceiptData,
} from "@/components/receipt/redemption-receipt";
import { fulfillTransactionAction } from "./actions";
import type { Transaction } from "@/lib/api/redemptions";

type Props = {
  initialTransactions: Transaction[];
};

function buildReceiptData(
  tx: Transaction,
  overrideStatus?: Transaction["status"]
): ReceiptData {
  return {
    receipt_number: tx.receipt_number,
    transaction_date: tx.transaction_date,
    resident: {
      full_name: tx.resident?.full_name ?? "-",
      resident_code: tx.resident?.resident_code ?? "-",
    },
    items: (tx.items ?? []).map((it) => ({
      item_name: it.reward?.item_name ?? "-",
      quantity: it.quantity,
      points_spent: it.points_spent,
    })),
    total_points: tx.total_points,
    remaining_balance: tx.balance_after,
    status: overrideStatus ?? tx.status,
    fulfilled_at: tx.fulfilled_at,
    officer_name: null,
  };
}

type StatusFilter = "all" | "pending" | "completed";

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Selesai" },
];

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RedemptionsClient({ initialTransactions }: Props) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);

  // State modal konfirmasi
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    transaction: Transaction | null;
  }>({
    isOpen: false,
    transaction: null,
  });

  const pendingCount = initialTransactions.filter(
    (t) => t.status === "pending"
  ).length;

  const filteredTransactions = initialTransactions.filter((t) => {
    const matchStatus =
      statusFilter === "all" ? true : t.status === statusFilter;
    const query = searchQuery.toLowerCase();
    const matchSearch =
      (t.resident?.full_name ?? "").toLowerCase().includes(query) ||
      (t.resident?.resident_code ?? "").toLowerCase().includes(query) ||
      t.receipt_number.toLowerCase().includes(query) ||
      (t.items ?? []).some((it) =>
        (it.reward?.item_name ?? "").toLowerCase().includes(query)
      );
    return matchStatus && matchSearch;
  });

  const handleFulfill = (transaction: Transaction) => {
    setConfirmModal({ isOpen: true, transaction });
  };

  const closeConfirmModal = () => {
    if (isPending) return;
    setConfirmModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handlePrintReceipt = (transaction: Transaction) => {
    printReceipt(buildReceiptData(transaction));
  };

  const handleConfirmFulfill = () => {
    const { transaction } = confirmModal;
    if (!transaction) return;

    setError("");
    setProcessingId(transaction.id);

    startTransition(async () => {
      try {
        await fulfillTransactionAction(transaction.id);
        setConfirmModal((prev) => ({ ...prev, isOpen: false, transaction: null }));
        setReceiptData(buildReceiptData(transaction, "completed"));
        router.refresh();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal memproses penukaran."
        );
      } finally {
        setProcessingId(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Antrean Penukaran</h2>
          <p className="text-sm text-gray-500 text-left">Kelola permintaan penukaran hadiah dari warga.</p>
        </div>
        <div className="inline-flex items-center px-4 py-2 rounded-md bg-amber-50 text-amber-800 text-sm font-semibold self-start sm:self-auto">
          <Clock size={16} className="mr-2" />
          {pendingCount} menunggu diproses
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center space-x-1 bg-gray-100 rounded-md p-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3 py-1.5 text-sm font-medium rounded ${
                  statusFilter === tab.value
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex-1 flex items-center relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={18} className="text-gray-400" />
            </span>
            <input
              type="text"
              placeholder="Cari warga, nomor struk, atau barang..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">No. Struk</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Warga</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Hadiah</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Poin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Waktu Penukaran</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-gray-400">
                    Tidak ada permintaan penukaran.
                  </td>
                </tr>
              )}
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50 transition-colors align-top">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-gray-900">{tx.receipt_number}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{formatDate(tx.transaction_date)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-medium text-gray-900">
                      <User size={14} className="mr-2 text-gray-400" />
                      {tx.resident?.full_name ?? "-"}
                      {tx.resident?.resident_code && (
                        <span className="ml-2 text-xs text-gray-400">
                          ({tx.resident.resident_code})
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      {(tx.items ?? []).map((it) => (
                        <div key={it.id} className="flex items-center text-sm text-gray-600">
                          <Gift size={14} className="mr-2 text-pink-500 shrink-0" />
                          {it.reward?.item_name ?? "-"}
                          <span className="ml-1 text-xs text-gray-400">x{it.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-bold text-red-600">
                      <Zap size={14} className="mr-1" />
                      -{Number(tx.total_points).toLocaleString("id-ID")} Poin
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        tx.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : tx.status === "completed"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {tx.status === "pending"
                        ? "Menunggu Diambil"
                        : tx.status === "completed"
                        ? "Selesai"
                        : "Dibatalkan"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {tx.fulfilled_at ? (
                      <div className="flex items-center text-sm text-gray-900">
                        <CheckCircle2 size={14} className="mr-1 text-green-500" />
                        {formatDate(tx.fulfilled_at)}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="inline-flex flex-col items-end gap-2">
                      {tx.status === "pending" ? (
                        <button
                          onClick={() => handleFulfill(tx)}
                          disabled={isPending}
                          className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-bold rounded shadow-sm text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
                        >
                          {isPending && processingId === tx.id && (
                            <Loader2 className="animate-spin mr-1 h-3 w-3" />
                          )}
                          Serahkan Semua
                        </button>
                      ) : (
                        <span className="inline-flex items-center text-xs text-gray-400">
                          {tx.status === "completed" ? (
                            <>
                              <CheckCircle2 size={14} className="mr-1 text-green-500" />
                              Selesai
                            </>
                          ) : (
                            <>
                              <XCircle size={14} className="mr-1 text-red-400" />
                              Dibatalkan
                            </>
                          )}
                        </span>
                      )}
                      <button
                        onClick={() => handlePrintReceipt(tx)}
                        className="inline-flex items-center px-3 py-1 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
                      >
                        <Printer size={14} className="mr-1" />
                        Cetak Struk
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Konfirmasi Penyerahan"
        message={
          <>
            Serahkan semua item pada struk{" "}
            <strong>{confirmModal.transaction?.receipt_number}</strong> kepada{" "}
            <strong>{confirmModal.transaction?.resident?.full_name ?? "warga ini"}</strong>?
          </>
        }
        confirmLabel="Serahkan Semua"
        variant="success"
        isPending={isPending}
        onConfirm={handleConfirmFulfill}
        onCancel={closeConfirmModal}
      />

      <ReceiptModal
        data={receiptData}
        isOpen={receiptData !== null}
        onClose={() => setReceiptData(null)}
      />
    </div>
  );
}
