import Link from "next/link";
import { Coins, Gift, History, Recycle } from "lucide-react";
import { getResidentSession } from "@/lib/auth/resident-session";
import { getResidentById } from "@/lib/api/resident-portal";
import ResidentIdCard from "@/components/resident/resident-id-card";

function QuickCard({
  href,
  icon: Icon,
  title,
  subtitle,
}: {
  href: string;
  icon: typeof Gift;
  title: string;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-2 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-colors hover:border-green-200 hover:bg-green-50"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-700">
        <Icon size={20} />
      </span>
      <span className="text-sm font-semibold text-gray-900">{title}</span>
      <span className="text-xs text-gray-400">{subtitle}</span>
    </Link>
  );
}

export default async function ResidentHomePage() {
  const session = await getResidentSession();
  const profile = session ? await getResidentById(session.id) : null;

  if (!profile) {
    return (
      <div className="p-6 text-sm text-gray-500">
        Data warga tidak ditemukan.
      </div>
    );
  }

  return (
    <div className="space-y-5 p-5">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-400">Selamat datang,</p>
          <h1 className="text-lg font-bold text-gray-900">
            Halo, {profile.full_name}!
          </h1>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">
          {profile.full_name.charAt(0).toUpperCase()}
        </div>
      </header>

      {/* Kartu poin */}
      <div className="rounded-2xl bg-gray-900 p-5 text-white">
        <p className="text-[10px] uppercase tracking-widest text-gray-400">
          Total Poin Aktif
        </p>
        <div className="mt-2 flex items-center gap-2">
          <Coins size={24} className="text-amber-400" />
          <span className="text-3xl font-bold">
            {Number(profile.total_points).toLocaleString("id-ID")}
          </span>
          <span className="text-sm text-gray-400">Poin</span>
        </div>
      </div>

      <ResidentIdCard
        code={profile.resident_code}
        fullName={profile.full_name}
      />

      <div className="grid grid-cols-2 gap-3">
        <QuickCard
          href="/resident/rewards"
          icon={Gift}
          title="Katalog Hadiah"
          subtitle="Tukar poinmu"
        />
        <QuickCard
          href="/resident/history"
          icon={History}
          title="Riwayat"
          subtitle="Setor & tukar"
        />
      </div>

      <div className="flex items-center justify-center gap-2 pt-2 text-[11px] text-gray-400">
        <Recycle size={14} />
        Setor sampahmu, kumpulkan poin, tukar hadiah.
      </div>
    </div>
  );
}
