"use client";

import { useState } from "react";
import { 
  Search, 
  Clock, 
  CheckCircle2, 
  XCircle,
  User,
  Gift,
  Zap,
  ChevronLeft,
  ChevronRight,
  MoreVertical
} from "lucide-react";

// Dummy data for Redemptions Queue
const initialRedemptions = [
  { id: "RED-0001", date: "2026-11-08 11:30", resident: "Budi Santoso", resident_id: "WRG-0001", item: "Minyak Goreng 1L", points: 500, status: "pending" },
  { id: "RED-0002", date: "2026-11-08 12:05", resident: "Siti Nurhaliza", resident_id: "WRG-0002", item: "Beras Premium 5kg", points: 2500, status: "pending" },
  { id: "RED-0003", date: "2026-11-07 09:15", resident: "Dewi Lestari", resident_id: "WRG-0004", item: "Deterjen Cair 800ml", points: 800, status: "completed" },
  { id: "RED-0004", date: "2026-11-06 14:20", resident: "Budi Santoso", resident_id: "WRG-0001", item: "Gula Pasir 1kg", points: 600, status: "canceled" },
];

export default function RedemptionsPage() {
  const [redemptions, setRedemptions] = useState(initialRedemptions);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRedemptions = redemptions.filter(r => 
    r.resident.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.item.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Antrean Penukaran</h2>
          <p className="text-sm text-gray-500 text-left">Kelola permintaan penukaran hadiah dari warga.</p>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center relative">
          <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
            <Search size={18} className="text-gray-400" />
          </span>
          <input
            type="text"
            placeholder="Cari warga atau barang..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal & ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Warga</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Barang Ditukar</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Poin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRedemptions.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{item.date}</div>
                    <div className="text-xs text-gray-500">{item.id}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-medium text-gray-900">
                      <User size={14} className="mr-2 text-gray-400" />
                      {item.resident}
                      <span className="ml-2 text-xs text-gray-400">({item.resident_id})</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-600">
                      <Gift size={14} className="mr-2 text-pink-500" />
                      {item.item}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-bold text-red-600">
                      <Zap size={14} className="mr-1" />
                      -{item.points} Poin
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${item.status === 'pending' ? 'bg-amber-100 text-amber-800' : 
                        item.status === 'completed' ? 'bg-green-100 text-green-800' : 
                        'bg-red-100 text-red-800'}`}>
                      {item.status === 'pending' ? 'Menunggu Diambil' : 
                       item.status === 'completed' ? 'Selesai' : 'Dibatalkan'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {item.status === 'pending' ? (
                      <button className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-bold rounded shadow-sm text-white bg-green-600 hover:bg-green-700">
                        Serahkan Barang
                      </button>
                    ) : (
                      <button className="text-gray-400 hover:text-gray-600">
                        <MoreVertical size={18} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
