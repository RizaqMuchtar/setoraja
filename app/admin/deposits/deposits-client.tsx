"use client";

import { useState } from "react";
import { Download, Search, Recycle, User, Zap } from "lucide-react";

type Deposit = {
  id: string;
  resident_id: string;
  officer_id: string;
  category_id: string;
  weight: number;
  points_earned: number;
  deposit_date: string;
  resident?: { full_name: string; resident_code: string } | null;
  category?: { name: string; unit: string } | null;
};

type Props = {
  initialDeposits: Deposit[];
};

// Format tanggal ke Bahasa Indonesia dengan zona waktu WIB yang konsisten.
function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default function DepositsClient({ initialDeposits }: Props) {
  const [searchQuery, setSearchQuery] = useState("");

  const keyword = searchQuery.trim().toLowerCase();
  const filteredDeposits = initialDeposits.filter((deposit) => {
    if (!keyword) return true;
    const name = deposit.resident?.full_name?.toLowerCase() ?? "";
    const code = deposit.resident?.resident_code?.toLowerCase() ?? "";
    return name.includes(keyword) || code.includes(keyword);
  });

  const totalDeposits = filteredDeposits.length;
  const totalWeight = filteredDeposits.reduce((sum, d) => sum + Number(d.weight ?? 0), 0);
  const totalPoints = filteredDeposits.reduce((sum, d) => sum + Number(d.points_earned ?? 0), 0);

  const handleExport = () => {
    const header = ["Tanggal", "Kode Warga", "Nama Warga", "Kategori", "Berat", "Satuan", "Poin"];
    const rows = filteredDeposits.map((d) => [
      d.deposit_date,
      d.resident?.resident_code ?? "",
      d.resident?.full_name ?? "",
      d.category?.name ?? "",
      String(Number(d.weight ?? 0)),
      d.category?.unit ?? "",
      String(Number(d.points_earned ?? 0)),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `riwayat-setoran-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Riwayat Setoran</h2>
          <p className="text-sm text-gray-500 text-left">Daftar lengkap transaksi setoran sampah warga.</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleExport}
            disabled={filteredDeposits.length === 0}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 shadow-sm disabled:opacity-50"
          >
            <Download className="-ml-1 mr-2 h-4 w-4" />
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* Ringkasan / statistik atas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white shadow rounded-lg border border-gray-100 p-4">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Setoran</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{totalDeposits}</p>
        </div>
        <div className="bg-white shadow rounded-lg border border-gray-100 p-4">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Berat/Volume</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{totalWeight.toFixed(2)}</p>
        </div>
        <div className="bg-white shadow rounded-lg border border-gray-100 p-4">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Poin</p>
          <p className="mt-1 text-2xl font-bold text-green-700">{totalPoints}</p>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center relative">
          <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none text-gray-400">
            <Search size={18} />
          </span>
          <input
            type="text"
            placeholder="Cari nama warga atau kode warga..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Warga</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kategori</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Berat/Volume</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Poin</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredDeposits.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-400">
                    {initialDeposits.length === 0
                      ? "Belum ada data setoran."
                      : "Tidak ada setoran yang cocok dengan pencarian."}
                  </td>
                </tr>
              )}
              {filteredDeposits.map((deposit) => (
                <tr key={deposit.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{formatDate(deposit.deposit_date)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {deposit.resident ? (
                      <div className="flex items-center">
                        <User size={14} className="mr-2 text-gray-400" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">{deposit.resident.full_name}</div>
                          <div className="text-xs text-gray-500">{deposit.resident.resident_code}</div>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {deposit.category ? (
                      <div className="flex items-center text-sm text-gray-600">
                        <Recycle size={14} className="mr-2 text-green-500" />
                        {deposit.category.name}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-semibold text-gray-900">
                      {Number(deposit.weight)}{deposit.category?.unit ? ` ${deposit.category.unit}` : ""}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-bold text-green-700">
                      <Zap size={14} className="mr-1" />
                      +{Number(deposit.points_earned)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
          <p className="text-sm text-gray-700">
            Menampilkan <span className="font-medium">{filteredDeposits.length}</span> dari{" "}
            <span className="font-medium">{initialDeposits.length}</span> setoran
          </p>
        </div>
      </div>
    </div>
  );
}
