"use client";

import { X, Printer } from "lucide-react";
import { cn } from "@/lib/utils";

type ReportDocumentProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  periodText: string;
  summaryCards: {
    label: string;
    value: string;
  }[];
  tableHeaders: string[];
  tableRows: any[][];
  type: "deposit" | "redemption";
};

export default function ReportDocument({
  isOpen,
  onClose,
  title,
  periodText,
  summaryCards,
  tableHeaders,
  tableRows,
  type
}: ReportDocumentProps) {
  if (!isOpen) return null;

  const handlePrint = () => {
    const reportHtml = generateReportHtml({
      title,
      periodText,
      summaryCards,
      tableHeaders,
      tableRows,
      type
    });

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Pop-up diblokir. Izinkan pop-up untuk mencetak laporan.");
      return;
    }

    printWindow.document.write(reportHtml);
    printWindow.document.close();
    printWindow.focus();
    // Tunggu sebentar agar layout selesai sebelum cetak
    setTimeout(() => {
      printWindow.print();
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black bg-opacity-50 flex items-center justify-center overflow-y-auto p-4">
      <div className="bg-gray-100 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Toolbar */}
        <div className="bg-white px-6 py-3 border-b border-gray-200 flex items-center justify-between rounded-t-lg">
          <h3 className="font-semibold text-gray-800">Preview Laporan</h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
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

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-200">
          {/* Document Page (A4-like) */}
          <div className="bg-white mx-auto shadow-sm w-full max-w-[210mm] min-h-[297mm] p-[20mm] flex flex-col text-gray-900 font-sans">
            {/* Header Laporan */}
            <div className="flex justify-between items-start border-b-2 border-green-700 pb-6 mb-8">
              <div>
                <h1 className="text-3xl font-bold text-green-700">SetorAja</h1>
                <p className="text-sm text-gray-500 mt-1 uppercase tracking-widest">Bank Sampah Digital RW06</p>
              </div>
              <div className="text-right">
                <h2 className="text-xl font-bold uppercase tracking-tight">{title}</h2>
                <p className="text-sm text-gray-600 mt-1">Periode: {periodText}</p>
              </div>
            </div>

            {/* Summary Grid */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              {summaryCards.map((card, i) => (
                <div key={i} className="bg-gray-50 p-4 border border-gray-100 rounded-lg">
                  <p className="text-xs font-semibold text-gray-500 uppercase">{card.label}</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{card.value}</p>
                </div>
              ))}
            </div>

            {/* Main Table */}
            <div className="flex-1">
              <h3 className="text-sm font-bold uppercase text-gray-700 mb-3 border-b border-gray-200 pb-1">
                {type === "deposit" ? "Rekapitulasi per Kategori" : "Rekapitulasi Penukaran Hadiah"}
              </h3>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50">
                    {tableHeaders.map((header, i) => (
                      <th 
                        key={i} 
                        className={cn(
                          "border border-gray-200 px-3 py-2 text-left text-xs font-bold uppercase text-gray-600",
                          i >= 2 && "text-right"
                        )}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row, i) => (
                    <tr key={i} className="border-b border-gray-100">
                      {row.map((cell, j) => (
                        <td 
                          key={j} 
                          className={cn(
                            "border border-gray-200 px-3 py-2 text-sm text-gray-800",
                            j >= 2 && "text-right font-medium"
                          )}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {tableRows.length === 0 && (
                    <tr>
                      <td colSpan={tableHeaders.length} className="px-3 py-8 text-center text-gray-500 italic">
                        Tidak ada data untuk periode ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Generate HTML string untuk jendela cetak terpisah.
 * CSS di-inline agar tidak bergantung pada stylesheet app (isolasi penuh).
 */
function generateReportHtml({
  title,
  periodText,
  summaryCards,
  tableHeaders,
  tableRows,
  type
}: {
  title: string;
  periodText: string;
  summaryCards: { label: string; value: string }[];
  tableHeaders: string[];
  tableRows: any[][];
  type: "deposit" | "redemption";
}): string {
  const summaryHtml = summaryCards
    .map(
      (c) => `
    <div class="card">
      <div class="card-label">${c.label}</div>
      <div class="card-value">${c.value}</div>
    </div>`
    )
    .join("");

  const theadHtml = tableHeaders
    .map((h, i) => `<th class="${i >= 2 ? "text-right" : ""}">${h}</th>`)
    .join("");

  const tbodyHtml = tableRows
    .map(
      (row) => `
    <tr>
      ${row.map((cell, j) => `<td class="${j >= 2 ? "text-right" : ""}">${cell}</td>`).join("")}
    </tr>`
    )
    .join("");

  const emptyRow =
    tableRows.length === 0
      ? `<tr><td colspan="${tableHeaders.length}" style="text-align:center;padding:2rem;color:#999;font-style:italic;">Tidak ada data untuk periode ini.</td></tr>`
      : "";

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    color: #111827;
    padding: 15mm;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 3px solid #15803d;
    padding-bottom: 1.5rem;
    margin-bottom: 2rem;
  }
  .header .brand h1 {
    font-size: 1.8rem;
    color: #15803d;
    font-weight: bold;
  }
  .header .brand p {
    font-size: 0.7rem;
    color: #6b7280;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    margin-top: 0.25rem;
  }
  .header .title-area {
    text-align: right;
  }
  .header .title-area h2 {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: -0.02em;
    font-weight: bold;
  }
  .header .title-area p {
    font-size: 0.85rem;
    color: #4b5563;
    margin-top: 0.25rem;
  }
  .cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    margin-bottom: 2rem;
  }
  .card {
    background: #f9fafb;
    border: 1px solid #f3f4f6;
    border-radius: 0.5rem;
    padding: 1rem;
  }
  .card-label {
    font-size: 0.7rem;
    font-weight: 600;
    color: #6b7280;
    text-transform: uppercase;
  }
  .card-value {
    font-size: 1.25rem;
    font-weight: bold;
    color: #111827;
    margin-top: 0.25rem;
  }
  h3 {
    font-size: 0.85rem;
    font-weight: bold;
    text-transform: uppercase;
    color: #374151;
    border-bottom: 1px solid #e5e7eb;
    padding-bottom: 0.5rem;
    margin-bottom: 1rem;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  thead tr {
    background: #f9fafb;
  }
  th {
    border: 1px solid #e5e7eb;
    padding: 0.5rem 0.75rem;
    text-align: left;
    font-size: 0.7rem;
    font-weight: bold;
    text-transform: uppercase;
    color: #4b5563;
  }
  td {
    border: 1px solid #e5e7eb;
    padding: 0.5rem 0.75rem;
    font-size: 0.85rem;
    color: #1f2937;
  }
  .text-right { text-align: right; }
  tbody tr { border-bottom: 1px solid #f3f4f6; }
  @page { size: A4; margin: 15mm; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>SetorAja</h1>
      <p>Bank Sampah Digital RW06</p>
    </div>
    <div class="title-area">
      <h2>${title}</h2>
      <p>Periode: ${periodText}</p>
    </div>
  </div>
  <div class="cards">${summaryHtml}</div>
  <h3>${type === "deposit" ? "Rekapitulasi per Kategori" : "Rekapitulasi Penukaran Hadiah"}</h3>
  <table>
    <thead><tr>${theadHtml}</tr></thead>
    <tbody>${tbodyHtml}${emptyRow}</tbody>
  </table>
</body>
</html>`;
}