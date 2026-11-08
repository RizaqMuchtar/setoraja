import Link from "next/link";
import {
  Recycle,
  Users,
  AlertTriangle,
  ClipboardList,
  ArrowRight,
  Package,
  Clock,
  Plus,
} from "lucide-react";
import { getDashboardData } from "@/lib/api/dashboard";

// Data selalu diambil terbaru dari Supabase (bukan di-cache).
export const dynamic = "force-dynamic";

function formatWeight(value: number) {
  return value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

export default async function AdminDashboardPage() {
  const data = await getDashboardData();

  const stats = [
    {
      name: "Sampah Terkumpul (Bulan Ini)",
      value: `${formatWeight(data.totalWasteThisMonth)} kg`,
      icon: Recycle,
      color: "bg-blue-50 text-blue-700",
      trend: `${data.totalPointsThisMonth.toLocaleString("id-ID")} poin diberikan`,
    },
    {
      name: "Total Warga Aktif",
      value: data.activeResidentsCount.toLocaleString("id-ID"),
      icon: Users,
      color: "bg-green-50 text-green-700",
      trend: "Warga dengan status aktif",
    },
    {
      name: "Penukaran Menunggu",
      value: data.pendingRedemptionsCount.toLocaleString("id-ID"),
      icon: ClipboardList,
      color: "bg-purple-50 text-purple-700",
      trend: "Perlu segera diproses",
    },
    {
      name: "Peringatan Stok Hadiah",
      value: data.lowStockRewards.length.toLocaleString("id-ID"),
      icon: AlertTriangle,
      color: "bg-amber-50 text-amber-700",
      trend: "Barang dengan stok ≤ 10 unit",
    },
  ];

  const maxWeight = Math.max(
    1,
    ...data.weeklySeries.map((d) => d.weight)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Ringkasan Operasional</h2>
          <p className="text-sm text-gray-500 text-left">Selamat datang kembali, Petugas.</p>
        </div>
        <div className="flex space-x-3">
          <Link
            href="/admin/deposits/new"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
          >
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            Input Setoran
          </Link>
        </div>
      </div>

      {/* Kartu Statistik */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.name}
            className="bg-white overflow-hidden shadow rounded-lg border border-gray-100"
          >
            <div className="p-5">
              <div className="flex items-center">
                <div className={`flex-shrink-0 rounded-md p-3 ${item.color}`}>
                  <item.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate text-left">{item.name}</dt>
                    <dd>
                      <div className="text-lg font-bold text-gray-900 text-left">{item.value}</div>
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="font-medium text-green-700">{item.trend}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Grafik Setoran 7 Hari Terakhir */}
        <div className="bg-white shadow rounded-lg border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Grafik Setoran Mingguan</h3>
            <span className="text-xs text-gray-500">7 Hari Terakhir</span>
          </div>
          <div className="h-64 bg-gray-50 rounded-lg flex items-end justify-around px-4 pb-2">
            {data.weeklySeries.map((day, i) => {
              const height = day.weight > 0 ? (day.weight / maxWeight) * 100 : 0;
              return (
                <div
                  key={i}
                  className="w-8 bg-green-500 rounded-t-sm"
                  style={{ height: `${height}%` }}
                  title={`${day.label}: ${formatWeight(day.weight)} kg`}
                ></div>
              );
            })}
          </div>
          <div className="flex justify-around mt-2 text-xs text-gray-500">
            {data.weeklySeries.map((day, i) => (
              <span key={i}>{day.label}</span>
            ))}
          </div>
        </div>

        {/* Aktivitas Terakhir (Setoran Terbaru) */}
        <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">Aktivitas Terakhir</h3>
            <Link
              href="/admin/reports"
              className="text-sm text-green-600 hover:text-green-700 font-medium flex items-center"
            >
              Lihat Semua <ArrowRight size={14} className="ml-1" />
            </Link>
          </div>
          <ul className="divide-y divide-gray-100">
            {data.recentDeposits.length === 0 && (
              <li className="px-6 py-8 text-center text-sm text-gray-400">
                Belum ada aktivitas setoran.
              </li>
            )}
            {data.recentDeposits.map((deposit) => (
              <li key={deposit.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    {deposit.category ? (
                      <Recycle className="h-5 w-5 text-gray-400" />
                    ) : (
                      <Package className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate text-left">
                      {deposit.resident?.full_name ?? "Warga"}
                    </p>
                    <p className="text-sm text-gray-500 text-left">
                      Input Setoran:{" "}
                      <span className="font-medium">
                        {formatWeight(Number(deposit.weight))}{" "}
                        {deposit.category?.unit ?? "kg"} {deposit.category?.name ?? ""}
                      </span>
                    </p>
                  </div>
                  <div className="flex-shrink-0 text-xs text-gray-400 flex items-center">
                    <Clock size={12} className="mr-1" />
                    {new Date(deposit.deposit_date).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
