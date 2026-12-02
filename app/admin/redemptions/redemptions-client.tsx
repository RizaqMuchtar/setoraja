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
} from "lucide-react";
import ConfirmModal from "@/components/ui/confirm-modal";
import { fulfillRedemptionAction } from "./actions";

type Redemption = {
  id: string;
  resident_id: string;
  reward_id: string;
  quantity: number;
  points_spent: number;
  status: "pending" | "completed" | "canceled";
  redemption_date: string;
  fulfilled_at: string | null;
  fulfilled_by: string | null;
  resident?: { full_name: string; resident_code: string } | null;
  reward?: { item_name: string } | null;
};

type Props = {
  initialRedemptions: Redemption[];
};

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

export default function RedemptionsClient({ initialRedemptions }: Props) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  // State modal konfirmasi
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    redemption: Redemption | null;
  }>({
    isOpen: false,
    redemption: null,
  });

  const pendingCount = initialRedemptions.filter(
    (r) => r.status === "pending"
  ).length;

  const filteredRedemptions = initialRedemptions.filter((r) => {
    const matchStatus =
      statusFilter === "all" ? true : r.status === statusFilter;
    const query = searchQuery.toLowerCase();
    const matchSearch =
      (r.resident?.full_name ?? "").toLowerCase().includes(query) ||
      (r.resident?.resident_code ?? "").toLowerCase().includes(query) ||
      (r.reward?.item_name ?? "").toLowerCase().includes(query);
    return matchStatus && matchSearch;
  });

  const handleFulfill = (redemption: Redemption) => {
    setConfirmModal({
      isOpen: true,
      redemption,
    });
  };

  const closeConfirmModal = () => {
    if (isPending) return;
    setConfirmModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleConfirmFulfill = () => {
    const { redemption } = confirmModal;
    if (!redemption) return;

    setError("");
    setProcessingId(redemption.id);

    startTransition(async () => {
      try {
        await fulfillRedemptionAction(redemption.id);
        setConfirmModal((prev) => ({ ...prev, isOpen: false, redemption: null }));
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
              placeholder="Cari warga atau barang..."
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Warga</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hadiah</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jumlah</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Poin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRedemptions.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-400">
                    Tidak ada permintaan penukaran.
                  </td>
                </tr>
              )}
              {filteredRedemptions.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{formatDate(item.redemption_date)}</div>
                    <div className="text-xs text-gray-400">{item.id.slice(0, 8)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-medium text-gray-900">
                      <User size={14} className="mr-2 text-gray-400" />
                      {item.resident?.full_name ?? "-"}
                      {item.resident?.resident_code && (
                        <span className="ml-2 text-xs text-gray-400">
                          ({item.resident.resident_code})
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-600">
                      <Gift size={14} className="mr-2 text-pink-500" />
                      {item.reward?.item_name ?? "-"}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-600">{item.quantity}x</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-bold text-red-600">
                      <Zap size={14} className="mr-1" />
                      -{Number(item.points_spent).toLocaleString("id-ID")} Poin
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        item.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : item.status === "completed"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {item.status === "pending"
                        ? "Menunggu Diambil"
                        : item.status === "completed"
                        ? "Selesai"
                        : "Dibatalkan"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {item.status === "pending" ? (
                      <button
                        onClick={() => handleFulfill(item)}
                        disabled={isPending}
                        className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-bold rounded shadow-sm text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
                      >
                        {isPending && processingId === item.id && (
                          <Loader2 className="animate-spin mr-1 h-3 w-3" />
                        )}
                        Serahkan Barang
                      </button>
                    ) : (
                      <span className="inline-flex items-center text-xs text-gray-400">
                        {item.status === "completed" ? (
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
            Serahkan{" "}
            <strong>
              {confirmModal.redemption?.reward?.item_name ?? "hadiah"}
            </strong>{" "}
            kepada{" "}
            <strong>
              {confirmModal.redemption?.resident?.full_name ?? "warga ini"}
            </strong>
            ?
          </>
        }
        confirmLabel="Serahkan Hadiah"
        variant="success"
        isPending={isPending}
        onConfirm={handleConfirmFulfill}
        onCancel={closeConfirmModal}
      />
    </div>
  );
}
