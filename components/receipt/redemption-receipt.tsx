"use client";

import { X, Printer } from "lucide-react";

export type ReceiptItem = {
  item_name: string;
  quantity: number;
  points_spent: number;
};

export type ReceiptData = {
  receipt_number: string;
  transaction_date: string;
  resident: { full_name: string; resident_code: string; address?: string };
  items: ReceiptItem[];
  total_points: number;
  remaining_balance: number;
  status: "pending" | "completed" | "canceled";
  fulfilled_at?: string | null;
  officer_name?: string | null;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatNumber(value: number) {
  return Number(value).toLocaleString("id-ID");
}

const STATUS_TEXT: Record<ReceiptData["status"], string> = {
  pending: "MENUNGGU DIAMBIL",
  completed: "SUDAH DIAMBIL",
  canceled: "DIBATALKAN",
};

export function printReceipt(data: ReceiptData) {
  const html = generateReceiptHtml(data);
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Pop-up diblokir. Izinkan pop-up untuk mencetak struk.");
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 300);
}

export default function ReceiptModal({
  data,
  isOpen,
  onClose,
}: {
  data: ReceiptData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black bg-opacity-50 flex items-center justify-center overflow-y-auto p-4">
      <div className="bg-gray-100 rounded-lg shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="bg-white px-4 py-3 border-b border-gray-200 flex items-center justify-between rounded-t-lg">
          <h3 className="font-semibold text-gray-800">Preview Struk</h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => printReceipt(data)}
              className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
            >
              <Printer size={16} className="mr-2" />
              Cetak / Simpan PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-200">
          <div className="bg-white mx-auto shadow-sm w-[80mm] p-4 text-gray-900 font-mono text-xs">
            <div className="text-center leading-tight">
              <p className="font-bold text-sm">SetorAja</p>
              <p className="text-[10px] text-gray-500">
                Bank Sampah Digital RW06
              </p>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-0.5">
              <div className="flex justify-between">
                <span>No</span>
                <span>{data.receipt_number}</span>
              </div>
              <div className="flex justify-between">
                <span>Warga</span>
                <span>
                  {data.resident.full_name} ({data.resident.resident_code})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tgl</span>
                <span>{formatDate(data.transaction_date)}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-1">
              {data.items.map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {item.item_name} x{item.quantity}
                  </span>
                  <span>-{formatNumber(item.points_spent)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-0.5">
              <div className="flex justify-between font-bold">
                <span>Total Poin</span>
                <span>-{formatNumber(data.total_points)}</span>
              </div>
              <div className="flex justify-between">
                <span>Sisa Saldo</span>
                <span>{formatNumber(data.remaining_balance)}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="text-center font-bold">
              {STATUS_TEXT[data.status]}
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="flex justify-between">
              <span>Petugas</span>
              <span>{data.officer_name ?? "-"}</span>
            </div>

            <div className="text-center mt-2 text-gray-500">Terima kasih 🌱</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function generateReceiptHtml(d: ReceiptData): string {
  const itemsHtml = d.items
    .map(
      (i) =>
        `<tr><td>${i.item_name} x${i.quantity}</td><td class="r">-${formatNumber(i.points_spent)}</td></tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${d.receipt_number}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Courier New', monospace; font-size: 11px; color: #000; width: 76mm; }
  .c { text-align: center; }
  .b { font-weight: bold; }
  .sep { border-top: 1px dashed #000; margin: 6px 0; }
  .row { display: flex; justify-content: space-between; }
  table { width: 100%; border-collapse: collapse; }
  td.r { text-align: right; }
  @page { size: 80mm auto; margin: 2mm; }
</style>
</head>
<body>
  <div class="c b">SetorAja</div>
  <div class="c">Bank Sampah Digital RW06</div>
  <div class="sep"></div>
  <div class="row"><span>No</span><span>${d.receipt_number}</span></div>
  <div class="row"><span>Warga</span><span>${d.resident.full_name} (${d.resident.resident_code})</span></div>
  <div class="row"><span>Tgl</span><span>${formatDate(d.transaction_date)}</span></div>
  <div class="sep"></div>
  <table>${itemsHtml}</table>
  <div class="sep"></div>
  <div class="row b"><span>Total Poin</span><span>-${formatNumber(d.total_points)}</span></div>
  <div class="row"><span>Sisa Saldo</span><span>${formatNumber(d.remaining_balance)}</span></div>
  <div class="sep"></div>
  <div class="c b">${STATUS_TEXT[d.status]}</div>
  <div class="sep"></div>
  <div class="row"><span>Petugas</span><span>${d.officer_name ?? "-"}</span></div>
  <div class="c" style="margin-top:8px;color:#555;">Terima kasih 🌱</div>
</body>
</html>`;
}
