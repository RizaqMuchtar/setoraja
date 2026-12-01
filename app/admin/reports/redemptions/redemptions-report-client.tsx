"use client";

import { useState } from "react";
import {
  FileText,
  Gift,
  Printer,
  History,
  TrendingUp,
  Users,
  Zap,
  Download,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RedemptionReport } from "@/lib/api/reports";
import FilterBar from "../filter-bar";
import ReportDocument from "../report-document";
import { exportToCSV } from "@/lib/utils/csv-export";

type Props = {
  report: RedemptionReport;
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
}

export default function RedemptionsReportClient({ report }: Props) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const hasData = report.totalRedemptions > 0;

  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  let periodText = "";
  const { filter } = report;
  if (filter.periodType === "month") {
    periodText = `${months[filter.month! - 1]} ${filter.year}`;
  } else if (filter.periodType === "quarter") {
    periodText = `Kuartal ${filter.quarter}, ${filter.year}`;
  } else {
    periodText = `Tahun ${filter.year}`;
  }

  const summaryCards = [
    {
      label: "Total Penukaran",
      value: formatNumber(report.totalRedemptions),
      icon: History,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Total Poin Terpakai",
      value: formatNumber(report.totalPointsSpent),
      icon: Zap,
      color: "bg-yellow-50 text-yellow-600",
    },
    {
      label: "Warga Unik",
      value: formatNumber(report.uniqueResidents),
      icon: Users,
      color: "bg-pink-50 text-pink-600",
    },
    {
      label: "Item Hadiah",
      value: formatNumber(report.byReward.length),
      icon: Gift,
      color: "bg-green-50 text-green-600",
    },
  ];

  const handleExportSummary = () => {
    const headers = ["Hadiah", "Jumlah Ditukar", "Total Poin", "Jumlah Transaksi"];
    const rows = report.byReward.map(r => [
      r.name,
      r.quantity,
      r.points,
      r.count
    ]);
    exportToCSV(`Laporan_Penukaran_Ringkasan_${periodText.replace(/ /g, "_")}`, headers, rows);
  };

  const handleExportDetails = () => {
    const headers = ["Tanggal", "Kode Warga", "Nama Warga", "Hadiah", "Qty", "Poin", "Status"];
    const rows = report.details.map(d => [
      new Date(d.date).toLocaleDateString("id-ID"),
      d.residentCode,
      d.residentName,
      d.rewardName,
      d.quantity,
      d.points,
      d.status
    ]);
    exportToCSV(`Laporan_Penukaran_Transaksi_${periodText.replace(/ /g, "_")}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <FilterBar showCategoryFilter={false} showStatusFilter={true} />
        
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setIsPreviewOpen(true)}
            className="inline-flex items-center px-4 py-2 bg-green-600 border border-transparent text-sm font-medium rounded-md text-white hover:bg-green-700 shadow-sm transition-colors"
          >
            <Printer className="-ml-1 mr-2 h-4 w-4" />
            Generate Laporan
          </button>
          
          <div className="relative group">
            <button className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 shadow-sm transition-colors">
              <Download className="-ml-1 mr-2 h-4 w-4" />
              Export CSV
            </button>
            <div className="absolute right-0 bottom-full mb-2 w-48 bg-white border border-gray-200 rounded-md shadow-lg hidden group-hover:block z-10">
              <button 
                onClick={handleExportSummary}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 border-b border-gray-100"
              >
                Ringkasan Hadiah
              </button>
              <button 
                onClick={handleExportDetails}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Data Transaksi Mentah
              </button>
            </div>
          </div>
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
            <p className="mt-4 text-sm text-gray-500">{card.label}</p>
            <p className="mt-1 text-2xl font-black text-gray-900">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Tabel rekap per hadiah */}
      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center">
          <TrendingUp size={18} className="text-green-600 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900">Rekap per Hadiah</h3>
        </div>

        {hasData ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nama Hadiah
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Jumlah Ditukar (Qty)
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Poin
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Jumlah Transaksi
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {report.byReward.map((row) => (
                  <tr key={row.rewardId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {row.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-right">
                      {formatNumber(row.quantity)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-700 text-right">
                      {formatNumber(row.points)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-right">
                      {formatNumber(row.count)}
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
              Belum ada data penukaran
            </h3>
            <p className="mt-1 text-sm text-gray-500 max-w-sm">
              Tidak ada data penukaran hadiah pada periode ini. Coba ubah filter.
            </p>
          </div>
        )}
      </div>

      {/* Modal Laporan */}
      <ReportDocument
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Laporan Penukaran Hadiah"
        periodText={periodText}
        type="redemption"
        summaryCards={[
          { label: "Total Penukaran", value: formatNumber(report.totalRedemptions) },
          { label: "Total Poin Terpakai", value: formatNumber(report.totalPointsSpent) },
          { label: "Warga Unik", value: formatNumber(report.uniqueResidents) },
          { label: "Item Hadiah", value: formatNumber(report.byReward.length) },
        ]}
        tableHeaders={["Nama Hadiah", "Jumlah Ditukar", "Total Poin", "Jumlah Transaksi"]}
        tableRows={report.byReward.map(r => [
          r.name,
          formatNumber(r.quantity),
          formatNumber(r.points),
          formatNumber(r.count)
        ])}
      />
    </div>
  );
}
