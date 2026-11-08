import { getReport } from "@/lib/api/reports";
import ReportsClient from "./reports-client";

// Data selalu diambil terbaru dari Supabase (bukan di-cache).
export const dynamic = "force-dynamic";

// Format bulan yang valid: YYYY-MM dengan bulan 01-12.
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function currentMonth(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  // Di Next.js 15, searchParams adalah Promise.
  const params = await searchParams;
  const month =
    params.month && MONTH_PATTERN.test(params.month) ? params.month : currentMonth();

  const report = await getReport(month);

  return <ReportsClient report={report} month={month} />;
}
