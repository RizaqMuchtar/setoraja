"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Pencil,
  KeyRound,
  HelpCircle,
  LogOut,
  X,
  Loader2,
  Coins,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import ConfirmModal from "@/components/ui/confirm-modal";
import {
  changePasswordAction,
  updateProfileAction,
} from "@/app/resident/actions";
import type { ResidentProfile } from "@/lib/api/resident-portal";

type Banner = { type: "success" | "error"; text: string } | null;

export default function ProfileClient({ profile }: { profile: ResidentProfile }) {
  const router = useRouter();
  const [modal, setModal] = useState<"edit" | "password" | "help" | "logout" | null>(null);
  const [banner, setBanner] = useState<Banner>(null);
  const [isPending, startTransition] = useTransition();

  // Form state
  const [fullName, setFullName] = useState(profile.full_name);
  const [address, setAddress] = useState(profile.address);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  const closeModal = () => {
    if (isPending) return;
    setModal(null);
    setFormError("");
    setPassword("");
    setConfirmPassword("");
    setFullName(profile.full_name);
    setAddress(profile.address);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    startTransition(async () => {
      const res = await updateProfileAction({ fullName, address });
      if (res.ok) {
        setModal(null);
        setBanner({ type: "success", text: res.message });
        router.refresh();
      } else {
        setFormError(res.message);
      }
    });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (password !== confirmPassword) {
      setFormError("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    startTransition(async () => {
      const res = await changePasswordAction({ password });
      if (res.ok) {
        setModal(null);
        setPassword("");
        setConfirmPassword("");
        setBanner({ type: "success", text: res.message });
      } else {
        setFormError(res.message);
      }
    });
  };

  const handleLogout = () => {
    setModal("logout");
  };

  const handleConfirmLogout = () => {
    startTransition(async () => {
      await fetch("/api/auth/resident-logout", { method: "POST" });
      router.push("/");
      router.refresh();
    });
  };

  const menu = [
    { key: "edit" as const, icon: Pencil, label: "Edit Data Diri" },
    { key: "password" as const, icon: KeyRound, label: "Ganti Kata Sandi" },
    { key: "help" as const, icon: HelpCircle, label: "Bantuan & Laporan" },
  ];

  return (
    <div className="min-h-full pb-6">
      <header className="border-b border-gray-100 px-4 py-3">
        <h1 className="text-base font-bold text-gray-900">Profil</h1>
      </header>

      <div className="flex flex-col items-center px-6 pt-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-2xl font-bold text-green-700">
          {profile.full_name.charAt(0).toUpperCase()}
        </div>
        <p className="mt-3 text-lg font-bold text-gray-900">
          {profile.full_name}
        </p>
        <p className="text-xs text-gray-400">ID: {profile.resident_code}</p>
        <div className="mt-3 flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-sm font-bold text-gray-800">
          <Coins size={14} className="text-amber-500" />
          {Number(profile.total_points).toLocaleString("id-ID")} Poin
        </div>
      </div>

      {banner && (
        <div
          className={`mx-4 mt-5 flex items-start gap-2 rounded-lg p-3 text-sm ${
            banner.type === "success"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {banner.type === "success" ? (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      <div className="mt-5 divide-y divide-gray-100 border-y border-gray-100 bg-white">
        {menu.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setBanner(null);
              setModal(item.key);
            }}
            className="flex w-full items-center gap-3 px-5 py-4 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <item.icon size={18} className="text-gray-400" />
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isPending}
          className="flex w-full items-center gap-3 px-5 py-4 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          <LogOut size={18} className="text-red-500" />
          Keluar
        </button>
      </div>

      <p className="mt-6 text-center text-xs text-gray-400">
        Alamat: {profile.address}
      </p>

      {modal && (
        <div className="fixed inset-0 z-50 mx-auto flex w-full max-w-[420px] items-center justify-center bg-black/40 p-5">
          <div className="w-full rounded-2xl bg-white p-5 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">
                {modal === "edit" && "Edit Data Diri"}
                {modal === "password" && "Ganti Kata Sandi"}
                {modal === "help" && "Bantuan & Laporan"}
              </h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                {formError}
              </div>
            )}

            {modal === "edit" && (
              <form onSubmit={handleEdit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Alamat (RT/Blok)
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                  />
                </div>
                <ModalActions isPending={isPending} onCancel={closeModal} label="Simpan" />
              </form>
            )}

            {modal === "password" && (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Konfirmasi Kata Sandi
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                  />
                </div>
                <ModalActions isPending={isPending} onCancel={closeModal} label="Simpan" />
              </form>
            )}

            {modal === "help" && (
              <div className="space-y-3 text-sm text-gray-600">
                <p>
                  Ada kendala dengan setoran atau penukaran? Hubungi petugas
                  Bank Sampah RW06:
                </p>
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="font-semibold text-gray-800">Pos RW06</p>
                  <p className="text-xs text-gray-500">
                    Setiap hari kerja, 08.00 - 16.00 WIB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full rounded-xl bg-green-600 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={modal === "logout"}
        title="Konfirmasi Keluar"
        message="Apakah Anda yakin ingin keluar dari akun ini?"
        confirmLabel="Keluar Sekarang"
        variant="warning"
        isPending={isPending}
        onConfirm={handleConfirmLogout}
        onCancel={closeModal}
      />
    </div>
  );
}

function ModalActions({
  isPending,
  onCancel,
  label,
}: {
  isPending: boolean;
  onCancel: () => void;
  label: string;
}) {
  return (
    <div className="flex justify-end gap-3 pt-1">
      <button
        type="button"
        onClick={onCancel}
        disabled={isPending}
        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
      >
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {label}
      </button>
    </div>
  );
}
