"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  Search,
  User,
  Scale,
  Zap,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  QrCode,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  searchResidentsAction,
  createDepositAction,
  getResidentByCodeAction,
  type ResidentOption,
} from "./actions";
import QrScanner from "./qr-scanner";

type Category = {
  id: string;
  name: string;
  unit: string;
  point_multiplier: number;
};

type Props = {
  categories: Category[];
};

export default function NewDepositClient({ categories }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ResidentOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [resident, setResident] = useState<ResidentOption | null>(null);

  const [categoryId, setCategoryId] = useState("");
  const [weight, setWeight] = useState("");

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [successPoints, setSuccessPoints] = useState<number | null>(null);
  const [showScanner, setShowScanner] = useState(false);

  const selectedCategory = categories.find((c) => c.id === categoryId) ?? null;
  const weightValue = parseFloat(weight);
  const pointsEarned =
    selectedCategory && Number.isFinite(weightValue) && weightValue > 0
      ? Math.round(weightValue * selectedCategory.point_multiplier)
      : 0;

  // Pencarian warga dengan debounce sederhana ~300ms.
  useEffect(() => {
    const keyword = query.trim();
    if (keyword.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = await searchResidentsAction(keyword);
        if (active) setResults(data);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setIsSearching(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const selectResident = (option: ResidentOption) => {
    setResident(option);
    setQuery("");
    setResults([]);
    setError("");
  };

  const closeScanner = useCallback(() => {
    setShowScanner(false);
  }, []);

  const handleScanResult = useCallback(async (code: string) => {
    setShowScanner(false);
    try {
      const data = await getResidentByCodeAction(code);
      if (data) {
        setResident(data);
        setQuery("");
        setResults([]);
        setError("");
      } else {
        setError("Kode warga tidak ditemukan.");
      }
    } catch {
      setError("Gagal membaca data warga.");
    }
  }, []);

  const resetForm = () => {
    setResident(null);
    setQuery("");
    setResults([]);
    setCategoryId("");
    setWeight("");
    setError("");
    setSuccessPoints(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!resident) {
      setError("Pilih warga terlebih dahulu.");
      return;
    }
    if (!selectedCategory) {
      setError("Pilih kategori sampah.");
      return;
    }
    if (!Number.isFinite(weightValue) || weightValue <= 0) {
      setError("Berat harus berupa angka lebih dari 0.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await createDepositAction({
          residentId: resident.id,
          categoryId: selectedCategory.id,
          weight: weightValue,
        });
        setSuccessPoints(result.pointsEarned);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menyimpan setoran.");
      }
    });
  };

  if (successPoints !== null) {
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
            Setoran berhasil! <span className="font-bold text-green-700">+{successPoints} poin</span> telah
            ditambahkan ke akun {resident?.full_name ?? "warga"}.
          </p>
        </div>
        <div className="flex flex-col space-y-3 pt-4">
          <button
            onClick={resetForm}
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
        <Link href="/admin/deposits" className="p-2 hover:bg-gray-100 rounded-full text-gray-500">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-2xl font-bold text-gray-900">Input Setoran Baru</h2>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Kiri: Pencarian Warga */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6">
          <h3 className="text-lg font-semibold text-gray-900 text-left">1. Cari Data Warga</h3>

          <div className="flex gap-2 items-start">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Masukkan nama atau kode warga..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
              />
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                {isSearching ? <Loader2 size={20} className="animate-spin" /> : <Search size={20} />}
              </span>

              {results.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                {results.map((option) => (
                  <li key={option.id}>
                    <button
                      type="button"
                      onClick={() => selectResident(option)}
                      className="w-full text-left px-4 py-3 hover:bg-green-50 border-b border-gray-100 last:border-b-0"
                    >
                      <div className="text-sm font-medium text-gray-900">{option.full_name}</div>
                      <div className="text-xs text-gray-500">
                        {option.resident_code} · {option.total_points} poin
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowScanner(true)}
              className="shrink-0 flex items-center justify-center h-[50px] w-[50px] border border-gray-300 rounded-lg text-gray-600 hover:bg-green-50 hover:text-green-700 hover:border-green-300"
              title="Scan QR kartu warga"
            >
              <QrCode size={22} />
            </button>
          </div>

          {resident ? (
            <div className="bg-green-50 border border-green-100 rounded-lg p-4 flex items-center space-x-4">
              <div className="h-12 w-12 rounded-full bg-green-200 flex items-center justify-center text-green-700">
                <User size={24} />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold text-green-800">{resident.full_name}</p>
                <p className="text-xs text-green-600">{resident.resident_code}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-green-600 uppercase font-semibold">Poin Saat Ini</p>
                <p className="text-lg font-bold text-green-800">{resident.total_points}</p>
              </div>
            </div>
          ) : (
            <div className="border-2 border-dashed border-gray-200 rounded-lg p-12 text-center text-gray-400">
              Cari warga untuk memulai setoran
            </div>
          )}
        </div>

        {/* Kanan: Form Setoran */}
        <div
          className={cn(
            "bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6 transition-opacity",
            !resident && "opacity-50 pointer-events-none"
          )}
        >
          <h3 className="text-lg font-semibold text-gray-900 text-left">2. Data Setoran</h3>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 text-left">
                Pilih Kategori Sampah
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-3 border border-gray-300 rounded-lg text-sm focus:ring-green-500 focus:border-green-500"
              >
                <option value="">-- Pilih kategori --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.point_multiplier} poin/{cat.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 text-left">
                  Berat / Volume ({selectedCategory?.unit || "kg"})
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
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
                <label className="block text-sm font-medium text-gray-700 mb-2 text-left">
                  Poin Didapat
                </label>
                <div className="w-full bg-gray-50 border border-gray-200 rounded-lg py-3 px-4 flex items-center justify-between">
                  <span className="text-gray-400">
                    <Zap size={20} />
                  </span>
                  <span className="text-xl font-bold text-green-700">{pointsEarned} Poin</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending || !resident || !selectedCategory || pointsEarned <= 0}
              className="w-full flex items-center justify-center py-3 px-4 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 disabled:opacity-50"
            >
              {isPending ? <Loader2 className="animate-spin mr-2" /> : null}
              Simpan Setoran
            </button>
          </form>
        </div>
      </div>

      {showScanner && (
        <QrScanner onClose={closeScanner} onResult={handleScanResult} />
      )}
    </div>
  );
}
