"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  Key,
  User,
  Coins,
  Loader2,
  X,
  Plus,
} from "lucide-react";
import ConfirmModal from "@/components/ui/confirm-modal";
import {
  updateResidentStatusAction,
  resetResidentPasswordAction,
} from "./actions";

type Resident = {
  id: string;
  resident_code: string;
  full_name: string;
  email: string;
  total_points: number;
  status: "active" | "blocked";
};

type Props = {
  initialResidents: Resident[];
};

export default function ResidentsClient({ initialResidents }: Props) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  // State modal reset password
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selected, setSelected] = useState<Resident | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [modalError, setModalError] = useState("");

  // State modal konfirmasi status (blokir/buka)
  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    resident: Resident | null;
    nextStatus: "active" | "blocked";
  }>({
    isOpen: false,
    resident: null,
    nextStatus: "active",
  });

  const q = searchQuery.toLowerCase();
  const filteredResidents = initialResidents.filter(
    (r) =>
      r.full_name.toLowerCase().includes(q) ||
      r.resident_code.toLowerCase().includes(q)
  );

  const openReset = (resident: Resident) => {
    setSelected(resident);
    setPassword("");
    setConfirmPassword("");
    setModalError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isPending) return;
    setIsModalOpen(false);
    setSelected(null);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setModalError("");

    if (password.length < 6) {
      setModalError("Password minimal 6 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setModalError("Konfirmasi password tidak cocok.");
      return;
    }

    startTransition(async () => {
      try {
        await resetResidentPasswordAction(selected.id, password);
        setIsModalOpen(false);
        setSelected(null);
        router.refresh();
      } catch (err) {
        setModalError(
          err instanceof Error ? err.message : "Gagal mereset password."
        );
      }
    });
  };

  const handleToggleStatus = (resident: Resident) => {
    const nextStatus = resident.status === "active" ? "blocked" : "active";
    setStatusModal({
      isOpen: true,
      resident,
      nextStatus,
    });
  };

  const closeStatusModal = () => {
    if (isPending) return;
    setStatusModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleConfirmStatus = () => {
    const { resident, nextStatus } = statusModal;
    if (!resident) return;

    setError("");
    startTransition(async () => {
      try {
        await updateResidentStatusAction(resident.id, nextStatus);
        setStatusModal((prev) => ({ ...prev, isOpen: false, resident: null }));
        router.refresh();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal mengubah status warga."
        );
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 text-left">Data Warga</h2>
          <p className="text-sm text-gray-500 text-left">
            Kelola data warga terdaftar di RW06. Menampilkan {filteredResidents.length} dari{" "}
            {initialResidents.length} warga.
          </p>
        </div>
        <Link
          href="/admin/residents/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
        >
          <Plus size={18} />
          Tambah Warga
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white shadow rounded-lg border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center relative">
          <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
            <Search size={18} className="text-gray-400" />
          </span>
          <input
            type="text"
            placeholder="Cari nama atau kode warga..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kode Warga</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Poin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredResidents.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-gray-400">
                    Belum ada warga yang cocok.
                  </td>
                </tr>
              )}
              {filteredResidents.map((resident) => (
                <tr key={resident.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                        <User size={20} />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-semibold text-gray-900">{resident.full_name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-600">{resident.resident_code}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-600">{resident.email}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm font-bold text-green-700">
                      <Coins size={14} className="mr-1" />
                      {Number(resident.total_points).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${resident.status === "active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                      {resident.status === "active" ? "Aktif" : "Diblokir"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-3">
                      <button
                        onClick={() => openReset(resident)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Reset Password"
                      >
                        <Key size={18} />
                      </button>
                      {resident.status === "active" ? (
                        <button
                          onClick={() => handleToggleStatus(resident)}
                          disabled={isPending}
                          className="text-red-600 hover:text-red-900 disabled:opacity-50"
                          title="Blokir"
                        >
                          <ShieldAlert size={18} />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleStatus(resident)}
                          disabled={isPending}
                          className="text-green-600 hover:text-green-900 disabled:opacity-50"
                          title="Buka Blokir"
                        >
                          <ShieldCheck size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={closeModal}></div>
          <div className="relative bg-white rounded-xl shadow-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Reset Password</h3>
                <p className="text-xs text-gray-500">{selected.full_name} · {selected.resident_code}</p>
              </div>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            {modalError && (
              <div className="bg-red-50 border-l-4 border-red-400 p-3 text-sm text-red-700 mb-4">
                {modalError}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 text-left">Password Baru</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 text-left">Konfirmasi Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isPending}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  {isPending && <Loader2 className="animate-spin mr-2 h-4 w-4" />}
                  Simpan Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={statusModal.isOpen}
        title={
          statusModal.nextStatus === "blocked" ? "Blokir Warga" : "Buka Blokir"
        }
        message={
          <>
            Apakah Anda yakin ingin{" "}
            {statusModal.nextStatus === "blocked" ? "memblokir" : "membuka blokir"}{" "}
            warga <strong>{statusModal.resident?.full_name}</strong>?
          </>
        }
        confirmLabel={
          statusModal.nextStatus === "blocked" ? "Blokir" : "Buka Blokir"
        }
        variant={statusModal.nextStatus === "blocked" ? "danger" : "success"}
        isPending={isPending}
        onConfirm={handleConfirmStatus}
        onCancel={closeStatusModal}
      />
    </div>
  );
}
