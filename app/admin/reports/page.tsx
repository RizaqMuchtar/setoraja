import { getReport, PeriodType } from "@/lib/api/reports";
import { getCategories } from "@/lib/api/categories";
import ReportsClient from "./reports-client";
import ReportsTabs from "./reports-tabs";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ 
    periodType?: string;
    year?: string;
    month?: string;
    quarter?: string;
    categories?: string;
  }>;
}) {
  const params = await searchParams;
  
  const filter = {
    periodType: (params.periodType as PeriodType) || "month",
    year: parseInt(params.year || new Date().getFullYear().toString()),
    month: parseInt(params.month || (new Date().getMonth() + 1).toString()),
    quarter: parseInt(params.quarter || Math.ceil((new Date().getMonth() + 1) / 3).toString()),
    categoryIds: params.categories?.split(",").filter(Boolean),
  };

  const [report, categories] = await Promise.all([
    getReport(filter),
    getCategories()
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col">
        <h2 className="text-2xl font-bold text-gray-900">Laporan</h2>
        <p className="text-sm text-gray-500">
          Analisis dan unduh rekapitulasi data Bank Sampah.
        </p>
      </div>

      <ReportsTabs />
      
      <ReportsClient 
        report={report} 
        categories={categories} 
      />
    </div>
  );
}
