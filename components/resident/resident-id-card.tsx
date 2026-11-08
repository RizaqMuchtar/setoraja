"use client";

import { QRCodeSVG } from "qrcode.react";

export default function ResidentIdCard({
  code,
  fullName,
}: {
  code: string;
  fullName: string;
}) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-green-600 to-emerald-500 p-5 text-white shadow-lg">
      <p className="text-[10px] uppercase tracking-widest text-green-100">
        Kartu Warga SetorAja
      </p>
      <p className="mt-1 truncate text-lg font-bold">{fullName}</p>

      <div className="mt-4 flex items-center gap-4 rounded-xl bg-white p-3">
        <QRCodeSVG value={code} size={88} level="M" />
        <div className="min-w-0 text-gray-900">
          <p className="text-[10px] uppercase tracking-widest text-gray-400">
            ID Warga
          </p>
          <p className="truncate text-base font-bold">{code}</p>
          <p className="mt-1 text-xs text-gray-500">
            Tunjukkan kode ini saat mau setor
          </p>
        </div>
      </div>
    </div>
  );
}
