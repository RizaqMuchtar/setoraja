"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, Filter, ChevronDown, Check } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

type Category = {
  id: string;
  name: string;
};

type FilterBarProps = {
  categories?: Category[];
  showCategoryFilter?: boolean;
  showStatusFilter?: boolean;
};

export default function FilterBar({ 
  categories = [], 
  showCategoryFilter = true,
  showStatusFilter = false
}: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Current filter values from URL or defaults
  const periodType = searchParams.get("periodType") || "month";
  const year = parseInt(searchParams.get("year") || new Date().getFullYear().toString());
  const month = parseInt(searchParams.get("month") || (new Date().getMonth() + 1).toString());
  const quarter = parseInt(searchParams.get("quarter") || Math.ceil((new Date().getMonth() + 1) / 3).toString());
  const status = searchParams.get("status") || "all";
  const selectedCategoryIds = searchParams.get("categories")?.split(",").filter(Boolean) || [];

  const [isCategoryOpen, setIsCategoryOpen] = useState(false);

  const updateFilters = (newFilters: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value === null) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
    router.push(`?${params.toString()}`);
  };

  const toggleCategory = (id: string) => {
    let newSelected: string[];
    if (selectedCategoryIds.includes(id)) {
      newSelected = selectedCategoryIds.filter(i => i !== id);
    } else {
      newSelected = [...selectedCategoryIds, id];
    }
    updateFilters({ categories: newSelected.length > 0 ? newSelected.join(",") : null });
  };

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  return (
    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-4 mb-6">
      <div className="flex flex-wrap items-center gap-4">
        {/* Period Type */}
        <div className="flex flex-col space-y-1">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Periode</label>
          <select
            value={periodType}
            onChange={(e) => updateFilters({ periodType: e.target.value })}
            className="block w-full py-2 pl-3 pr-10 border border-gray-300 bg-white rounded-md text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
          >
            <option value="month">Bulanan</option>
            <option value="quarter">Triwulanan</option>
            <option value="year">Tahunan</option>
          </select>
        </div>

        {/* Dynamic Period Selectors */}
        {periodType === "month" && (
          <div className="flex flex-col space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Bulan</label>
            <select
              value={month}
              onChange={(e) => updateFilters({ month: e.target.value })}
              className="block w-full py-2 pl-3 pr-10 border border-gray-300 bg-white rounded-md text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
            >
              {months.map((name, i) => (
                <option key={i + 1} value={i + 1}>{name}</option>
              ))}
            </select>
          </div>
        )}

        {periodType === "quarter" && (
          <div className="flex flex-col space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Triwulan</label>
            <select
              value={quarter}
              onChange={(e) => updateFilters({ quarter: e.target.value })}
              className="block w-full py-2 pl-3 pr-10 border border-gray-300 bg-white rounded-md text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
            >
              <option value="1">Kuartal 1 (Jan-Mar)</option>
              <option value="2">Kuartal 2 (Apr-Jun)</option>
              <option value="3">Kuartal 3 (Jul-Sep)</option>
              <option value="4">Kuartal 4 (Okt-Des)</option>
            </select>
          </div>
        )}

        <div className="flex flex-col space-y-1">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tahun</label>
          <select
            value={year}
            onChange={(e) => updateFilters({ year: e.target.value })}
            className="block w-full py-2 pl-3 pr-10 border border-gray-300 bg-white rounded-md text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
          >
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        {/* Category Multi-select */}
        {showCategoryFilter && (
          <div className="flex flex-col space-y-1 relative">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Kategori Sampah</label>
            <button
              onClick={() => setIsCategoryOpen(!isCategoryOpen)}
              className="flex items-center justify-between w-48 py-2 px-3 border border-gray-300 bg-white rounded-md text-sm text-left focus:outline-none focus:ring-1 focus:ring-green-500"
            >
              <span className="truncate">
                {selectedCategoryIds.length === 0 
                  ? "Semua Kategori" 
                  : `${selectedCategoryIds.length} Kategori Terpilih`}
              </span>
              <ChevronDown size={14} className="text-gray-400" />
            </button>
            
            {isCategoryOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsCategoryOpen(false)}></div>
                <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-md shadow-lg z-20 py-1 max-h-60 overflow-auto">
                  <div 
                    className="flex items-center px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                    onClick={() => updateFilters({ categories: null })}
                  >
                    <div className={cn(
                      "w-4 h-4 border rounded mr-2 flex items-center justify-center",
                      selectedCategoryIds.length === 0 ? "bg-green-500 border-green-500" : "border-gray-300"
                    )}>
                      {selectedCategoryIds.length === 0 && <Check size={12} className="text-white" />}
                    </div>
                    Semua Kategori
                  </div>
                  {categories.map(cat => (
                    <div 
                      key={cat.id}
                      className="flex items-center px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer"
                      onClick={() => toggleCategory(cat.id)}
                    >
                      <div className={cn(
                        "w-4 h-4 border rounded mr-2 flex items-center justify-center",
                        selectedCategoryIds.includes(cat.id) ? "bg-green-500 border-green-500" : "border-gray-300"
                      )}>
                        {selectedCategoryIds.includes(cat.id) && <Check size={12} className="text-white" />}
                      </div>
                      {cat.name}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Status Filter (for Redemptions) */}
        {showStatusFilter && (
          <div className="flex flex-col space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</label>
            <select
              value={status}
              onChange={(e) => updateFilters({ status: e.target.value })}
              className="block w-full py-2 pl-3 pr-10 border border-gray-300 bg-white rounded-md text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
            >
              <option value="all">Semua Status</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="canceled">Canceled</option>
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
