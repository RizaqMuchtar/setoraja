"use client";

import { 
  FileText, 
  Download, 
  TrendingUp, 
  BarChart3, 
  PieChart,
  Calendar
} from "lucide-react";

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Laporan & Statistik</h2>
          <p className="text-sm text-gray-500 text-left">Analisis data setoran dan penukaran RW06.</p>
        </div>
        <div className="flex space-x-2">
          <button className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 shadow-sm">
            <Download className="-ml-1 mr-2 h-4 w-4" />
            Unduh Laporan Bulanan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center space-y-4 min-h-[200px]">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
            <TrendingUp size={32} />
          </div>
          <h3 className="font-bold text-gray-900">Total Sampah Terkumpul</h3>
          <p className="text-3xl font-black text-blue-600">12,450 kg</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center space-y-4 min-h-[200px]">
          <div className="p-3 bg-green-50 text-green-600 rounded-full">
            <ZapIcon size={32} />
          </div>
          <h3 className="font-bold text-gray-900">Total Poin Beredar</h3>
          <p className="text-3xl font-black text-green-600">45,200</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center space-y-4 min-h-[200px]">
          <div className="p-3 bg-pink-50 text-pink-600 rounded-full">
            <GiftIcon size={32} />
          </div>
          <h3 className="font-bold text-gray-900">Total Penukaran Hadiah</h3>
          <p className="text-3xl font-black text-pink-600">184</p>
        </div>
      </div>

      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center space-y-4">
        <div className="flex justify-center">
          <BarChart3 size={64} className="text-gray-200" />
        </div>
        <h3 className="text-lg font-medium text-gray-900">Visualisasi Data</h3>
        <p className="text-gray-500 max-w-md mx-auto">
          Fitur grafik lengkap akan tersedia setelah integrasi data real dengan Supabase selesai dilakukan.
        </p>
        <button className="text-green-600 font-bold hover:underline">
          Pelajari selengkapnya tentang integrasi data &rarr;
        </button>
      </div>
    </div>
  );
}

function ZapIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
  )
}

function GiftIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 12 20 22 4 22 4 12"/><rect width="20" height="5" x="2" y="7"/><line x1="12" x2="12" y1="22" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>
  )
}
