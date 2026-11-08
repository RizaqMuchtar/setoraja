"use client";

import { useState, useEffect } from "react";
import { 
  Search, 
  User, 
  Scale, 
  Zap, 
  CheckCircle2, 
  ArrowLeft,
  Loader2
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Dummy data for categories
const categories = [
  { id: "1", name: "Plastik", unit: "kg", point_multiplier: 2 },
  { id: "2", name: "Jelantah", unit: "liter", point_multiplier: 1 },
  { id: "3", name: "Kardus Bekas", unit: "kg", point_multiplier: 1.5 },
];

export default function NewDepositPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedResident, setSelectedResident] = useState<any>(null);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [weight, setWeight] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Calculated points
  const pointsEarned = selectedCategory && weight 
    ? Math.round(parseFloat(weight) * selectedCategory.point_multiplier) 
    : 0;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Dummy search result
    setSelectedResident({
      id: "1",
      resident_code: "WRG-0001-RW06",
      full_name: "Budi Santoso",
      total_points: 2450,
      avatar_url: null
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResident || !selectedCategory || !weight) return;

    setIsSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      setShowSuccess(true);
    }, 1500);
  };

  if (showSuccess) {
    return (
      <div className="max-w-md mx-auto mt-12 text-center space-y-6 bg-white p-8 rounded-xl shadow-sm border border-gray-100">
        <div className="flex justify-center">
          <div className="h-20 w-20 bg-green-100 rounded-full flex items-center justify-center text-green-600">
            <CheckCircle2 size={48} />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Setoran Berhasil!</h2>
          <p className="text-gray-500 mt-2">
            Poin sebesar <span className="font-bold text-green-700">{pointsEarned} Poin</span> telah ditambahkan ke akun {selectedResident.full_name}.
          </p>
        </div>
        <div className="flex flex-col space-y-3 pt-4">
          <button 
            onClick={() => {
              setShowSuccess(false);
              setWeight("");
              setSelectedCategory(null);
            }}
            className="w-full py-2 px-4 bg-green-600 text-white rounded-md font-medium hover:bg-green-700"
          >
            Input Setoran Lagi
          </button>
          <Link 
            href="/admin/dashboard"
            className="w-full py-2 px-4 bg-gray-100 text-gray-700 rounded-md font-medium hover:bg-gray-200"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center space-x-4">
        <Link href="/admin/dashboard" className="p-2 hover:bg-gray-100 rounded-full text-gray-500">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-2xl font-bold text-gray-900">Input Setoran Baru</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Resident Search */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6">
          <h3 className="text-lg font-semibold text-gray-900 text-left">1. Cari Data Warga</h3>
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="Masukkan ID Warga atau Nama..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-24 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
            />
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
              <Search size={20} />
            </span>
            <button 
              type="submit"
              className="absolute right-2 inset-y-2 px-4 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
            >
              Cari
            </button>
          </form>

          {selectedResident ? (
            <div className="bg-green-50 border border-green-100 rounded-lg p-4 flex items-center space-x-4">
              <div className="h-12 w-12 rounded-full bg-green-200 flex items-center justify-center text-green-700">
                <User size={24} />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold text-green-800">{selectedResident.full_name}</p>
                <p className="text-xs text-green-600">{selectedResident.resident_code}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-green-600 uppercase font-semibold">Poin Saat Ini</p>
                <p className="text-lg font-bold text-green-800">{selectedResident.total_points}</p>
              </div>
            </div>
          ) : (
            <div className="border-2 border-dashed border-gray-200 rounded-lg p-12 text-center text-gray-400">
              Cari warga untuk memulai setoran
            </div>
          )}
        </div>

        {/* Right: Deposit Form */}
        <div className={cn(
          "bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6 transition-opacity",
          !selectedResident && "opacity-50 pointer-events-none"
        )}>
          <h3 className="text-lg font-semibold text-gray-900 text-left">2. Data Setoran</h3>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 text-left">Pilih Kategori Sampah</label>
              <div className="grid grid-cols-3 gap-3">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={cn(
                      "py-3 px-2 border rounded-lg text-xs font-medium transition-all text-center",
                      selectedCategory?.id === cat.id 
                        ? "bg-green-600 text-white border-green-600 shadow-md" 
                        : "bg-white text-gray-600 border-gray-200 hover:border-green-300"
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 text-left">
                  Berat / Volume ({selectedCategory?.unit || 'kg'})
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                  />
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                    <Scale size={20} />
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 text-left">Poin Didapat</label>
                <div className="w-full bg-gray-50 border border-gray-200 rounded-lg py-3 px-4 flex items-center justify-between">
                  <span className="text-gray-400"><Zap size={20} /></span>
                  <span className="text-xl font-bold text-green-700">{pointsEarned} Poin</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !selectedCategory || !weight}
              className="w-full flex items-center justify-center py-3 px-4 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : null}
              Konfirmasi Setoran
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
