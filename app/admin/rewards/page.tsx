"use client";

import { useState } from "react";
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Package,
  Zap,
  AlertCircle,
  Image as ImageIcon
} from "lucide-react";

// Dummy data for Rewards
const initialRewards = [
  { id: "1", item_name: "Minyak Goreng 1L", point_cost: 500, stock_quantity: 12, supplier: "Toko Makmur", image_url: null, is_active: true },
  { id: "2", item_name: "Beras Premium 5kg", point_cost: 2500, stock_quantity: 3, supplier: "Bulog", image_url: null, is_active: true },
  { id: "3", item_name: "Deterjen Cair 800ml", point_cost: 800, stock_quantity: 8, supplier: "Indomarco", image_url: null, is_active: true },
  { id: "4", item_name: "Gula Pasir 1kg", point_cost: 600, stock_quantity: 1, supplier: "Toko Makmur", image_url: null, is_active: true },
];

export default function RewardsPage() {
  const [rewards] = useState(initialRewards);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRewards = rewards.filter(r => 
    r.item_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Katalog & Stok Hadiah</h2>
          <p className="text-sm text-gray-500 text-left">Kelola stok barang dan harga poin penukaran.</p>
        </div>
        <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700">
          <Plus className="-ml-1 mr-2 h-5 w-5" />
          Tambah Barang
        </button>
      </div>

      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center relative">
          <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
            <Search size={18} className="text-gray-400" />
          </span>
          <input
            type="text"
            placeholder="Cari nama barang..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Barang</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Harga (Poin)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sisa Stok</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRewards.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-12 w-12 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 overflow-hidden border border-gray-200">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.item_name} className="h-full w-full object-cover" />
                        ) : (
                          <ImageIcon size={20} />
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-bold text-gray-900">{item.item_name}</div>
                        <div className="text-xs text-gray-500">ID: REW-{item.id.padStart(4, '0')}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-bold text-green-700">
                      <Zap size={14} className="mr-1" />
                      {item.point_cost} Poin
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="flex items-center text-sm font-medium text-gray-900">
                        <Package size={14} className="mr-2 text-gray-400" />
                        {item.stock_quantity} unit
                      </div>
                      {item.stock_quantity <= 3 && (
                        <span className="flex items-center text-[10px] font-bold text-amber-600 mt-1 uppercase">
                          <AlertCircle size={10} className="mr-1" /> Stok Menipis
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {item.supplier}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-2">
                      <button className="text-blue-600 hover:text-blue-900"><Edit2 size={18} /></button>
                      <button className="text-red-600 hover:text-red-900"><Trash2 size={18} /></button>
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
