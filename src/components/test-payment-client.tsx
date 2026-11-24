"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Loader2, Lock, ShieldCheck, Zap } from "lucide-react";
import { formatMoney } from "@/lib/pricing";
import { DesignPreview } from "@/components/design-preview";
import type { CategoryKey } from "@/lib/constants";
import type { DesignDocument } from "@/lib/design";

interface TestItem {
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
}

export function TestPaymentClient({
  orderNumber,
  token,
  email,
  totalCents,
  currency,
  items,
}: {
  orderNumber: string;
  token: string;
  email: string;
  totalCents: number;
  currency: string;
  items: TestItem[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${orderNumber}/pay-test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo confirmar el pago de prueba.");
      router.push(`/checkout/success?order=${orderNumber}&token=${encodeURIComponent(token)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al confirmar el pago.");
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="panel">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/[0.07] p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <div className="text-sm font-semibold text-amber-300">Pago en modo de pruebas</div>
            <p className="mt-1 text-[11px] leading-5 text-amber-200/70">
              Stripe no está configurado en este entorno. Al confirmar, el pedido se marcará como pagado y se creará
              una orden de producción simulada. <strong>No se realizará ningún cargo real ni se solicitarán datos de tarjeta.</strong>
            </p>
          </div>
        </div>

        <div className="mt-6">
          <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">Pedido</div>
          <div className="display mt-1 text-2xl text-white">{orderNumber}</div>
          <div className="text-xs text-zinc-500">{email}</div>
        </div>

        <div className="mt-5 space-y-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400"><span>Método de pago</span><span>Simulado (test)</span></div>
          <div className="flex items-center justify-between text-xs text-zinc-400"><span>Proveedor de impresión</span><span>Modo test</span></div>
          <div className="flex items-center justify-between border-t border-white/[0.07] pt-2 text-sm font-semibold text-white"><span>Total</span><span>{formatMoney(totalCents, currency)}</span></div>
        </div>

        {error && <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/[0.07] p-3 text-xs text-red-300">{error}</div>}

        <button type="button" onClick={pay} disabled={loading} className="btn-primary mt-6 w-full py-4">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
          Confirmar pago de prueba · {formatMoney(totalCents, currency)}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-zinc-600">
          <ShieldCheck className="h-3 w-3 text-volt" /> Esta acción solo está disponible con ALLOW_TEST_PAYMENTS activo
        </p>
        <div className="mt-6 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[10px] leading-4 text-zinc-500">
          <p className="flex items-center gap-1.5 font-semibold text-zinc-300"><Zap className="h-3 w-3 text-volt" /> Cómo activar pagos reales</p>
          <p className="mt-1">Define <code className="rounded bg-white/10 px-1">STRIPE_SECRET_KEY</code> y <code className="rounded bg-white/10 px-1">STRIPE_WEBHOOK_SECRET</code>, reinicia la aplicación y desactiva <code className="rounded bg-white/10 px-1">ALLOW_TEST_PAYMENTS</code>. El checkout usará Stripe automáticamente.</p>
        </div>
      </div>

      <aside className="panel">
        <h2 className="font-display text-lg font-semibold text-white">Artículos</h2>
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex gap-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-ink-800 to-ink-900">
                <DesignPreview category={item.category} colorHex={item.colorHex} design={item.design} printFiles={item.printFiles} className="h-full w-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-semibold text-white">{item.name}</div>
                <div className="text-[9px] text-zinc-500">{item.color} · {item.size} · ×{item.quantity}</div>
              </div>
              <div className="text-[11px] text-white">{formatMoney(item.lineTotalCents, currency)}</div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
