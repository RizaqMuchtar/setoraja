import { getRedemptionsReport, PeriodType } from "@/lib/api/reports";
import RedemptionsReportClient from "./redemptions-report-client";
import ReportsTabs from "../reports-tabs";

export const dynamic = "force-dynamic";

export default async function RedemptionsReportPage({
  searchParams,
}: {
  searchParams: Promise<{ 
    periodType?: string;
    year?: string;
    month?: string;
    quarter?: string;
    status?: string;
  }>;
}) {
  const params = await searchParams;
  
  const filter = {
    periodType: (params.periodType as PeriodType) || "month",
    year: parseInt(params.year || new Date().getFullYear().toString()),
    month: parseInt(params.month || (new Date().getMonth() + 1).toString()),
    quarter: parseInt(params.quarter || Math.ceil((new Date().getMonth() + 1) / 3).toString()),
  };

  const report = await getRedemptionsReport(filter, params.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-col">
        <h2 className="text-2xl font-bold text-gray-900">Laporan</h2>
        <p className="text-sm text-gray-500">
          Analisis dan unduh rekapitulasi data Bank Sampah.
        </p>
      </div>

      <ReportsTabs />
      
      <RedemptionsReportClient report={report} />
    </div>
  );
}
