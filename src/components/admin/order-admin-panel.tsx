"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, PackagePlus, RefreshCw, RotateCcw, Save, Send, Truck } from "lucide-react";
import { ORDER_STATUSES, STATUS_LABELS } from "@/lib/constants";

interface FulfillmentInfo {
  id: string;
  externalId: string;
  status: string;
  mode: string;
  trackingNumber: string | null;
  trackingUrl: string | null;
  carrier: string | null;
}

export function OrderAdminPanel({
  orderId,
  status,
  paymentStatus,
  notes,
  fulfillment,
}: {
  orderId: string;
  status: string;
  paymentStatus: string;
  notes: string | null;
  fulfillment: FulfillmentInfo | null;
}) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState(status);
  const [nextNotes, setNextNotes] = useState(notes ?? "");
  const [trackingNumber, setTrackingNumber] = useState(fulfillment?.trackingNumber ?? "");
  const [trackingUrl, setTrackingUrl] = useState(fulfillment?.trackingUrl ?? "");
  const [carrier, setCarrier] = useState(fulfillment?.carrier ?? "");
  const [busy, setBusy] = useState<string | null>(null);

  async function run(action: string, data?: Record<string, unknown>, successMessage?: string) {
    setBusy(action);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data ? { action, data } : { action }),
      });
      const payload = (await response.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error || "No se pudo ejecutar la acción.");
      toast.success(successMessage || payload.message || "Acción completada.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error inesperado.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel">
        <h2 className="font-display text-lg font-semibold text-white">Estado y seguimiento</h2>
        <div className="mt-4 space-y-3">
          <div>
            <label className="label" htmlFor="order-status">Estado del pedido</label>
            <select id="order-status" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} className="select text-xs">
              {ORDER_STATUSES.map((key) => <option key={key} value={key}>{STATUS_LABELS[key] ?? key}</option>)}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="tracking-number">Nº de seguimiento</label>
              <input id="tracking-number" value={trackingNumber} onChange={(event) => setTrackingNumber(event.target.value)} className="input text-xs" placeholder="1Z999AA10123456784" />
            </div>
            <div>
              <label className="label" htmlFor="carrier">Transportista</label>
              <input id="carrier" value={carrier} onChange={(event) => setCarrier(event.target.value)} className="input text-xs" placeholder="DHL, UPS, SEUR…" />
            </div>
            <div>
              <label className="label" htmlFor="tracking-url">URL de seguimiento</label>
              <input id="tracking-url" value={trackingUrl} onChange={(event) => setTrackingUrl(event.target.value)} className="input text-xs" placeholder="https://…" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="notes">Notas internas</label>
            <textarea id="notes" value={nextNotes} onChange={(event) => setNextNotes(event.target.value)} className="textarea text-xs" rows={3} placeholder="Incidencias, cambios con el cliente, instrucciones de producción…" />
          </div>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => run("update", { status: nextStatus, notes: nextNotes, trackingNumber, trackingUrl, carrier })}
            className="btn-primary btn-sm w-full"
          >
            {busy === "update" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Guardar cambios
          </button>
          <p className="text-[9px] leading-4 text-zinc-600">Al marcar el pedido como enviado se envía un email de aviso al cliente con el seguimiento.</p>
        </div>
      </section>

      <section className="panel">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><Truck className="h-4 w-4 text-volt" /> Producción</h2>
        {fulfillment ? (
          <div className="mt-3 space-y-1.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11px] text-zinc-400">
            <div className="flex justify-between"><span>Estado</span><span className="font-semibold text-white">{STATUS_LABELS[fulfillment.status] ?? fulfillment.status}</span></div>
            <div className="flex justify-between"><span>Modo</span><span className={fulfillment.mode === "test" ? "text-amber-300" : "text-volt"}>{fulfillment.mode === "test" ? "Prueba" : "Real"}</span></div>
            <div className="flex justify-between gap-3"><span>ID proveedor</span><span className="truncate text-right text-zinc-300">{fulfillment.externalId}</span></div>
            {fulfillment.trackingNumber && <div className="flex justify-between gap-3"><span>Seguimiento</span><span className="text-right text-zinc-300">{fulfillment.trackingNumber}</span></div>}
          </div>
        ) : (
          <p className="mt-2 text-[11px] leading-5 text-zinc-500">Todavía no hay una orden de producción para este pedido.</p>
        )}

        <div className="mt-4 space-y-2">
          {paymentStatus === "PAID" && !fulfillment && (
            <button type="button" disabled={busy !== null} onClick={() => run("fulfill")} className="btn-secondary btn-sm w-full">
              {busy === "fulfill" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PackagePlus className="h-3.5 w-3.5" />}
              Crear orden de producción
            </button>
          )}
          {fulfillment?.mode === "test" && ["PENDING", "IN_PROGRESS"].includes(fulfillment.status) && (
            <button type="button" disabled={busy !== null} onClick={() => run("advance-test")} className="btn-secondary btn-sm w-full">
              {busy === "advance-test" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Simular envío (modo prueba)
            </button>
          )}
          {fulfillment?.mode === "test" && fulfillment.status === "SHIPPED" && (
            <button type="button" disabled={busy !== null} onClick={() => run("advance-test")} className="btn-secondary btn-sm w-full">
              {busy === "advance-test" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Marcar como entregado (modo prueba)
            </button>
          )}
          {fulfillment?.mode === "live" && ["FAILED", "CANCELLED"].includes(fulfillment.status) && (
            <button type="button" disabled={busy !== null} onClick={() => run("retry")} className="btn-secondary btn-sm w-full">
              {busy === "retry" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
              Reintentar producción
            </button>
          )}
          {fulfillment?.mode === "live" && !["FAILED", "CANCELLED"].includes(fulfillment.status) && (
            <button type="button" disabled={busy !== null} onClick={() => run("sync")} className="btn-secondary btn-sm w-full">
              {busy === "sync" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Sincronizar con Printful
            </button>
          )}
        </div>
        {paymentStatus !== "PAID" && (
          <p className="mt-3 text-[9px] leading-4 text-amber-300/70">El pedido debe estar pagado para crear la orden de producción.</p>
        )}
      </section>
    </div>
  );
}
