"use client";

import { useState } from "react";
import {
  FileText,
  Package,
  Printer,
  Scale,
  TrendingUp,
  Users,
  Zap,
  Download,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Report } from "@/lib/api/reports";
import { WasteCategory } from "@/lib/api/categories";
import FilterBar from "./filter-bar";
import ReportDocument from "./report-document";
import { exportToCSV } from "@/lib/utils/csv-export";

type Props = {
  report: Report;
  categories: WasteCategory[];
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
}

export default function ReportsClient({ report, categories }: Props) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const hasData = report.totalDeposits > 0;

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

  const handleExportSummary = () => {
    const headers = ["Kategori", "Satuan", "Jumlah Setoran", "Total Berat", "Total Poin"];
    const rows = report.byCategory.map(c => [
      c.name,
      c.unit,
      c.count,
      c.weight,
      c.points
    ]);
    exportToCSV(`Laporan_Setoran_Ringkasan_${periodText.replace(/ /g, "_")}`, headers, rows);
  };

  const handleExportDetails = () => {
    const headers = ["Tanggal", "Kode Warga", "Nama Warga", "Kategori", "Berat", "Satuan", "Poin"];
    const rows = report.details.map(d => [
      new Date(d.date).toLocaleDateString("id-ID"),
      d.residentCode,
      d.residentName,
      d.categoryName,
      d.weight,
      d.unit,
      d.points
    ]);
    exportToCSV(`Laporan_Setoran_Transaksi_${periodText.replace(/ /g, "_")}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <FilterBar categories={categories} />
        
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
                Ringkasan Kategori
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
              Tidak ada setoran sampah pada periode ini. Coba ubah filter.
            </p>
          </div>
        )}
      </div>

      {/* Modal Laporan */}
      <ReportDocument
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Laporan Setoran Sampah"
        periodText={periodText}
        type="deposit"
        summaryCards={[
          { label: "Total Setoran", value: formatNumber(report.totalDeposits) },
          { label: "Total Berat", value: `${formatNumber(report.totalWeight)} kg` },
          { label: "Total Poin", value: formatNumber(report.totalPointsDistributed) },
          { label: "Warga Unik", value: formatNumber(report.uniqueResidents) },
        ]}
        tableHeaders={["Kategori", "Satuan", "Jumlah Setoran", "Total Berat", "Total Poin"]}
        tableRows={report.byCategory.map(c => [
          c.name,
          c.unit,
          formatNumber(c.count),
          `${formatNumber(c.weight)} ${c.unit}`,
          formatNumber(c.points)
        ])}
      />
    </div>
  );
}
