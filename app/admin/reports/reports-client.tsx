"use client";

import { useRouter } from "next/navigation";
import {
  Calendar,
  FileText,
  Package,
  Printer,
  Scale,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

type CategoryReport = {
  categoryId: string;
  name: string;
  unit: string;
  weight: number;
  points: number;
  count: number;
};

type Report = {
  month: string;
  totalDeposits: number;
  totalWeight: number;
  totalPointsDistributed: number;
  uniqueResidents: number;
  byCategory: CategoryReport[];
};

type Props = {
  report: Report;
  month: string;
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
}

export default function ReportsClient({ report, month }: Props) {
  const router = useRouter();

  const handleMonthChange = (value: string) => {
    if (!value) return;
    router.push(`/admin/reports?month=${value}`);
  };

  const hasData = report.totalDeposits > 0;

  const summaryCards = [
    {
      label: "Total Setoran",
      value: formatNumber(report.totalDeposits),
      icon: Package,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Total Berat (kg)",
      value: `${formatNumber(report.totalWeight)} kg`,
      icon: Scale,
      color: "bg-green-50 text-green-600",
    },
    {
      label: "Total Poin Dibagikan",
      value: formatNumber(report.totalPointsDistributed),
      icon: Zap,
      color: "bg-yellow-50 text-yellow-600",
    },
    {
      label: "Warga Unik",
      value: formatNumber(report.uniqueResidents),
      icon: Users,
      color: "bg-pink-50 text-pink-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Laporan</h2>
          <p className="text-sm text-gray-500 text-left">
            Rekap data setoran sampah per periode bulan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Calendar size={18} className="text-gray-400" />
            </span>
            <input
              type="month"
              value={month}
              onChange={(e) => handleMonthChange(e.target.value)}
              className="pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 bg-white focus:ring-green-500 focus:border-green-500"
            />
          </div>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 shadow-sm"
          >
            <Printer className="-ml-1 mr-2 h-4 w-4" />
            Cetak
          </button>
        </div>
      </div>

      {/* Kartu ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="bg-white p-6 rounded-xl shadow-sm border border-gray-100"
          >
            <div className={cn("p-3 rounded-full inline-flex", card.color)}>
              <card.icon size={22} />
            </div>
            <p className="mt-4 text-sm text-gray-500 text-left">{card.label}</p>
            <p className="mt-1 text-2xl font-black text-gray-900 text-left">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Tabel rekap per kategori */}
      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center">
          <TrendingUp size={18} className="text-green-600 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900">Rekap per Kategori</h3>
        </div>

        {hasData ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Kategori
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Satuan
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Jumlah Setoran
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Berat
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Poin
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {report.byCategory.map((row) => (
                  <tr key={row.categoryId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {row.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 uppercase">
                      {row.unit}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-right">
                      {formatNumber(row.count)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-700 text-right">
                      {formatNumber(row.weight)} {row.unit}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-700 text-right">
                      {formatNumber(row.points)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 flex flex-col items-center justify-center text-center px-6">
            <FileText size={56} className="text-gray-200" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">
              Belum ada data setoran
            </h3>
            <p className="mt-1 text-sm text-gray-500 max-w-sm">
              Tidak ada setoran sampah pada periode ini. Coba pilih bulan lain.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
