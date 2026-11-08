"use client";

import { useState } from "react";
import { 
  Search, 
  MoreVertical, 
  ShieldCheck, 
  ShieldAlert, 
  Key,
  User,
  MapPin,
  Coins
} from "lucide-react";

// Dummy data for MVP UI
const initialResidents = [
  { id: "1", resident_code: "WRG-0001-RW06", full_name: "Budi Santoso", address: "RT 01 / Blok A-12", total_points: 2450, status: "active" },
  { id: "2", resident_code: "WRG-0002-RW06", full_name: "Siti Nurhaliza", address: "RT 02 / Blok C-05", total_points: 3200, status: "active" },
  { id: "3", resident_code: "WRG-0003-RW06", full_name: "Agus Pratama", address: "RT 01 / Blok B-01", total_points: 0, status: "blocked" },
  { id: "4", resident_code: "WRG-0004-RW06", full_name: "Dewi Lestari", address: "RT 03 / Blok D-09", total_points: 1250, status: "active" },
];

export default function ResidentsPage() {
  const [residents, setResidents] = useState(initialResidents);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredResidents = residents.filter(r => 
    r.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.resident_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Data Warga</h2>
          <p className="text-sm text-gray-500 text-left">Kelola data warga terdaftar di RW06.</p>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center relative">
          <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
            <Search size={18} className="text-gray-400" />
          </span>
          <input
            type="text"
            placeholder="Cari nama atau ID warga..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Warga</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Alamat</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Poin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredResidents.map((resident) => (
                <tr key={resident.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                        <User size={20} />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-semibold text-gray-900">{resident.full_name}</div>
                        <div className="text-xs text-gray-500">{resident.resident_code}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-600">
                      <MapPin size={14} className="mr-1 text-gray-400" />
                      {resident.address}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-bold text-green-700">
                      <Coins size={14} className="mr-1" />
                      {resident.total_points.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${resident.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {resident.status === 'active' ? 'Aktif' : 'Diblokir'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-3">
                      <button className="text-blue-600 hover:text-blue-900 title='Reset Password'"><Key size={18} /></button>
                      {resident.status === 'active' ? (
                        <button className="text-red-600 hover:text-red-900 title='Blokir'"><ShieldAlert size={18} /></button>
                      ) : (
                        <button className="text-green-600 hover:text-green-900 title='Aktifkan'"><ShieldCheck size={18} /></button>
                      )}
                    </div>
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
