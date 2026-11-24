"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export function InvoiceActions({ orderId }: { orderId: string }) {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2">
      <Link href={`/admin/orders/${orderId}`} className="btn-secondary btn-sm"><ArrowLeft className="h-3.5 w-3.5" /> Volver al pedido</Link>
      <button type="button" onClick={() => window.print()} className="btn-primary btn-sm"><Printer className="h-3.5 w-3.5" /> Imprimir / Guardar PDF</button>
    </div>
  );
}
