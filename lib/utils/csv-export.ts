/**
 * Utility untuk mengekspor data ke format CSV.
 */
export function exportToCSV(filename: string, headers: string[], rows: any[][]) {
  // Tambahkan BOM untuk Excel agar mendukung karakter UTF-8 (seperti simbol mata uang, dll)
  const BOM = "\uFEFF";
  
  const csvContent = [
    headers.join(","),
    ...rows.map(row => 
      row.map(cell => {
        // Escape double quotes and wrap in quotes if contains comma or newline
        const cellStr = String(cell ?? "");
        if (cellStr.includes(",") || cellStr.includes("\"") || cellStr.includes("\n")) {
          return `"${cellStr.replace(/"/g, "\"\"")}"`;
        }
        return cellStr;
      }).join(",")
    )
  ].join("\n");

  const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}_${new Date().getTime()}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
