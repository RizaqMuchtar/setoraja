"use client";

import { useEffect, useId, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { X } from "lucide-react";

type Props = {
  onClose: () => void;
  onResult: (code: string) => void;
};

export default function QrScanner({ onClose, onResult }: Props) {
  const regionId = useId().replace(/:/g, "");
  // Simpan callback di ref agar useEffect kamera tidak restart saat parent re-render.
  const onResultRef = useRef(onResult);
  const onCloseRef = useRef(onClose);
  onResultRef.current = onResult;
  onCloseRef.current = onClose;

  useEffect(() => {
    const scanner = new Html5Qrcode(regionId);
    let cancelled = false;

    // html5-qrcode tidak menangkap promise play(); saat video dihapus browser
    // melempar AbortError sebagai unhandled rejection. Redam khusus error ini.
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      if (
        reason?.name === "AbortError" &&
        typeof reason?.message === "string" &&
        reason.message.includes("removed from the document")
      ) {
        event.preventDefault();
      }
    };
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    // stop() melempar sinkron bila scanner belum/tidak berjalan,
    // jadi harus dibungkus try/catch + await (bukan .catch langsung).
    const stopScanner = async () => {
      try {
        await scanner.stop();
        scanner.clear();
      } catch {
        // Scanner tidak berjalan, abaikan.
      }
    };

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          if (cancelled) return;
          cancelled = true;
          onResultRef.current(decodedText);
        },
        () => {
          // Frame tanpa QR diabaikan.
        }
      )
      .then(() => {
        // Bila dibatalkan sebelum kamera siap, matikan agar kamera tidak nyala terus.
        if (cancelled) stopScanner();
      })
      .catch(() => {
        // Gagal akses kamera (izin ditolak / tidak ada kamera).
        if (!cancelled) onCloseRef.current();
      });

    return () => {
      cancelled = true;
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
      stopScanner();
    };
  }, [regionId]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl p-4 w-full max-w-md space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold text-gray-900">Scan Kartu Warga</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X size={20} />
          </button>
        </div>
        <div id={regionId} className="w-full rounded-lg overflow-hidden" />
        <p className="text-xs text-gray-500 text-center">
          Arahkan kamera ke QR pada kartu warga
        </p>
      </div>
    </div>
  );
}
