"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Clock, Copy, Loader2, Package, Truck } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/components/cart-provider";
import { DesignPreview } from "@/components/design-preview";
import { PayOrderButton } from "@/components/pay-order-button";
import { formatMoney } from "@/lib/pricing";
import { formatDateTime } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";
import type { CategoryKey } from "@/lib/constants";
import type { DesignDocument } from "@/lib/design";

interface SuccessOrder {
  orderNumber: string;
  email: string;
  paymentStatus: string;
  status: string;
  currency: string;
  totalCents: number;
  createdAt: string;
  items: Array<{
    id: string;
    name: string;
    size: string;
    color: string;
    colorHex: string;
    quantity: number;
    lineTotalCents: number;
    category: CategoryKey;
    design: DesignDocument | null;
    printFiles: Record<string, string>;
  }>;
  events: Array<{ id: string; status: string; message: string; createdAt: string }>;
  fulfillments: Array<{ id: string; status: string; mode: string; carrier?: string | null; trackingNumber?: string | null; trackingUrl?: string | null }>;
}

export function SuccessClient({
  initialOrder,
  token,
  emailReady,
}: {
  initialOrder: SuccessOrder;
  token: string | null;
  emailReady: boolean;
}) {
  const [order, setOrder] = useState(initialOrder);
  const [waited, setWaited] = useState(false);
  const { clear } = useCart();
  const cleared = useRef(false);

  useEffect(() => {
    if (order.paymentStatus === "PAID" && !cleared.current) {
      cleared.current = true;
      clear();
    }
  }, [order.paymentStatus, clear]);

  useEffect(() => {
    if (order.paymentStatus === "PAID") return;
    let active = true;
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/orders/${order.orderNumber}${token ? `?token=${encodeURIComponent(token)}` : ""}`);
        if (!response.ok) return;
        const data = await response.json();
        if (active && data.ok) {
          setOrder((current) => ({ ...current, ...data.order }));
        }
      } catch {
        // seguimos intentando
      }
    }, 4000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [order.paymentStatus, order.orderNumber, token]);

  const paid = order.paymentStatus === "PAID";
  const fulfillment = order.fulfillments[0];

  useEffect(() => {
    if (order.paymentStatus === "PAID") {
      setWaited(false);
      return;
    }
    const timer = setTimeout(() => setWaited(true), 20_000);
    return () => clearTimeout(timer);
  }, [order.paymentStatus]);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="relative overflow-hidden rounded-[32px] border border-white/[0.08] bg-gradient-to-b from-ink-800/70 to-ink-950 p-7 md:p-10">
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-volt/10 blur-3xl" />
        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-full ${paid ? "bg-volt text-ink-950" : "bg-white/10 text-zinc-300"}`}>
            {paid ? <Check className="h-8 w-8" /> : <Loader2 className="h-7 w-7 animate-spin" />}
          </div>
          <div>
            <div className="eyebrow">{paid ? "Pago confirmado" : "Confirmando pago"}</div>
            <h1 className="display mt-2 text-3xl text-white md:text-4xl">
              {paid ? "Tu pedido está en marcha." : "Estamos confirmando tu pago…"}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              {paid
                ? emailReady
                  ? "Te hemos enviado un email con la confirmación. Puedes seguir el estado en tiempo real desde aquí."
                  : "Tu pedido queda confirmado. Guarda este enlace para consultar el estado en cualquier momento."
                : "Esto puede tardar unos segundos. No cierres esta página; se actualizará automáticamente."}
            </p>
          </div>
        </div>

        <div className="relative mt-7 grid gap-3 sm:grid-cols-3">
          <InfoBox label="Pedido" value={order.orderNumber} copyable />
          <InfoBox label="Total" value={formatMoney(order.totalCents, order.currency)} />
          <InfoBox label="Fecha" value={formatDateTime(order.createdAt)} />
        </div>

        {paid && order.status === "PENDING" && (
          <div className="relative mt-4 flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] px-3 py-2 text-[11px] text-amber-200">
            <Clock className="h-3.5 w-3.5" /> Pago recibido. Preparando la orden de producción.
          </div>
        )}

        {!paid && waited && (
          <div className="relative mt-4 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3">
            <p className="text-[11px] leading-5 text-amber-200">
              El pago todavía no se ha confirmado. Si has cerrado la ventana de pago o la sesión ha caducado, puedes
              reanudarlo sin crear un pedido nuevo.
            </p>
            <div className="mt-2 max-w-xs">
              <PayOrderButton orderNumber={order.orderNumber} token={token} className="btn-primary btn-sm" label="Reanudar pago" />
            </div>
          </div>
        )}

        {fulfillment?.mode === "test" && (
          <div className="relative mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] px-3 py-2 text-[11px] leading-5 text-amber-200/80">
            <strong>Impresión en modo de pruebas.</strong> No se ha enviado nada a Printful. Configura{" "}
            <code className="rounded bg-black/25 px-1">PRINTFUL_API_KEY</code> y desactiva el modo de pruebas para producción real.
          </div>
        )}
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-[1fr_320px]">
        <div className="panel">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Seguimiento</h2>
            <span className="badge border-volt/25 bg-volt/10 text-volt">{STATUS_LABELS[order.status] ?? order.status}</span>
          </div>
          <ol className="mt-5 space-y-0">
            {order.events.map((event, index) => (
              <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
                {index < order.events.length - 1 && <span className="absolute left-[9px] top-5 h-full w-px bg-white/10" />}
                <span className={`mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full ${index === order.events.length - 1 ? "bg-volt text-ink-950" : "bg-white/10 text-zinc-400"}`}>
                  <Check className="h-2.5 w-2.5" />
                </span>
                <div>
                  <p className="text-[11px] leading-5 text-zinc-300">{event.message}</p>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-zinc-600">{formatDateTime(event.createdAt)}</p>
                </div>
              </li>
            ))}
            {order.events.length === 0 && <li className="text-xs text-zinc-500">Sin eventos todavía.</li>}
          </ol>

          {fulfillment?.trackingNumber && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-volt/20 bg-volt/[0.04] p-4">
              <div className="flex items-center gap-3">
                <Truck className="h-5 w-5 text-volt" />
                <div>
                  <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Seguimiento{fulfillment.carrier ? ` · ${fulfillment.carrier}` : ""}</div>
                  <div className="text-sm font-semibold text-white">{fulfillment.trackingNumber}</div>
                </div>
              </div>
              {fulfillment.trackingUrl && (
                <a href={fulfillment.trackingUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">Abrir seguimiento</a>
              )}
            </div>
          )}
        </div>

        <div className="panel">
          <h2 className="font-display text-lg font-semibold text-white">Artículos</h2>
          <div className="mt-4 space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex gap-3">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-ink-800 to-ink-900">
                  <DesignPreview category={item.category} colorHex={item.colorHex} design={item.design} printFiles={item.printFiles} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-semibold text-white">{item.name}</div>
                  <div className="text-[9px] text-zinc-500">{item.color} · {item.size} · ×{item.quantity}</div>
                </div>
                <div className="text-[11px] text-white">{formatMoney(item.lineTotalCents, order.currency)}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3 text-sm font-semibold text-white">
            <span>Total</span><span>{formatMoney(order.totalCents, order.currency)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link href={`/orders/${order.orderNumber}${token ? `?token=${encodeURIComponent(token)}` : ""}`} className="btn-primary">
          <Package className="h-4 w-4" /> Ver detalle del pedido
        </Link>
        <Link href="/shop" className="btn-secondary">Seguir comprando</Link>
        <Link href="/account" className="btn-ghost">Mi cuenta</Link>
      </div>
    </div>
  );
}

function InfoBox({ label, value, copyable }: { label: string; value: string; copyable?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3">
      <div className="text-[9px] uppercase tracking-[0.16em] text-zinc-500">{label}</div>
      <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-white">
        <span className="truncate">{value}</span>
        {copyable && (
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(value);
              toast.success("Número de pedido copiado");
            }}
            className="text-zinc-600 hover:text-volt"
            aria-label="Copiar"
          >
            <Copy className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}
