import Link from "next/link";
import Image from "next/image";
import { LogIn, ShieldCheck } from "lucide-react";
import MobileFrame from "@/components/resident/mobile-frame";

export default function RootPage() {
  return (
    <MobileFrame>
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <Image
          src="/BankSampahLogoJosJis.png"
          alt="Logo SetorAja"
          width={80}
          height={80}
          priority
          className="h-20 w-20 object-contain"
        />
        <h1 className="mt-6 text-3xl font-extrabold text-green-700">SetorAja</h1>
        <p className="mt-2 text-sm text-gray-600">Ubah Sampah Jadi Berkah</p>

        <div className="mt-10 w-full space-y-3">
          <Link
            href="/resident/login"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            <LogIn size={18} />
            Masuk
          </Link>
          <Link
            href="/admin/login"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50"
          >
            <ShieldCheck size={18} />
            Portal Petugas
          </Link>
        </div>

        <p className="mt-8 text-xs text-gray-400">
          Belum terdaftar? Hubungi Petugas RW06
        </p>
      </div>
    </MobileFrame>
  );
}
