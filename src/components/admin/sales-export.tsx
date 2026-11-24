"use client";

import { Download } from "lucide-react";

export interface SalesExportRow {
  orderNumber: string;
  date: string;
  customer: string;
  email: string;
  totalCents: number;
  taxCents: number;
  costCents: number;
  profitCents: number;
  status: string;
}

function csvValue(value: string | number): string {
  const text = String(value).replace(/"/g, '""');
  return `"${text}"`;
}

export function SalesExport({ rows }: { rows: SalesExportRow[] }) {
  function download() {
    const header = ["Pedido", "Fecha", "Cliente", "Email", "Total EUR", "IVA EUR", "Coste EUR", "Beneficio EUR", "Estado"];
    const lines = rows.map((row) =>
      [
        csvValue(row.orderNumber),
        csvValue(row.date),
        csvValue(row.customer),
        csvValue(row.email),
        csvValue((row.totalCents / 100).toFixed(2)),
        csvValue((row.taxCents / 100).toFixed(2)),
        csvValue((row.costCents / 100).toFixed(2)),
        csvValue((row.profitCents / 100).toFixed(2)),
        csvValue(row.status),
      ].join(";"),
    );
    const content = `\uFEFF${header.join(";")}\n${lines.join("\n")}`;
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kinetik-ventas-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  return (
    <button type="button" onClick={download} disabled={rows.length === 0} className="btn-secondary btn-sm">
      <Download className="h-3.5 w-3.5" /> Exportar CSV
    </button>
  );
}
