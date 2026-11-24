"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CircleDollarSign, Loader2, Plus, Save, Settings2, ShieldCheck, Trash2, Truck } from "lucide-react";
import { centsToInput, parseMoneyToCents, type PricingConfig, type VolumeDiscount } from "@/lib/pricing";
import type { FulfillmentSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

interface PricingState {
  currency: string;
  pricingMode: "catalog" | "cost_plus";
  marginPercent: string;
  customizationFee: string;
  personalizationCost: string;
  sizeUpcharge: string;
  shipping: string;
  freeShippingThreshold: string;
  taxPercent: string;
  volumeDiscounts: VolumeDiscount[];
}

function toState(pricing: PricingConfig): PricingState {
  return {
    currency: pricing.currency,
    pricingMode: pricing.pricingMode,
    marginPercent: String(pricing.marginPercent),
    customizationFee: centsToInput(pricing.customizationFeeCents),
    personalizationCost: centsToInput(pricing.personalizationCostCents),
    sizeUpcharge: centsToInput(pricing.sizeUpchargeCents),
    shipping: centsToInput(pricing.shippingCents),
    freeShippingThreshold: centsToInput(pricing.freeShippingThresholdCents),
    taxPercent: String(pricing.taxPercent),
    volumeDiscounts: pricing.volumeDiscounts,
  };
}

export function SettingsForm({
  initialPricing,
  initialFulfillment,
  printfulKeyConfigured,
}: {
  initialPricing: PricingConfig;
  initialFulfillment: FulfillmentSettings;
  printfulKeyConfigured: boolean;
}) {
  const router = useRouter();
  const [pricing, setPricing] = useState<PricingState>(() => toState(initialPricing));
  const [fulfillment, setFulfillment] = useState<FulfillmentSettings>(initialFulfillment);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updatePricing<K extends keyof PricingState>(key: K, value: PricingState[K]) {
    setPricing((previous) => ({ ...previous, [key]: value }));
  }

  function updateDiscount(index: number, patch: Partial<VolumeDiscount>) {
    setPricing((previous) => ({
      ...previous,
      volumeDiscounts: previous.volumeDiscounts.map((discount, position) => (position === index ? { ...discount, ...patch } : discount)),
    }));
  }

  function addDiscount() {
    setPricing((previous) => {
      const last = previous.volumeDiscounts[previous.volumeDiscounts.length - 1];
      const nextQty = last ? last.minQty + 5 : 5;
      return { ...previous, volumeDiscounts: [...previous.volumeDiscounts, { minQty: nextQty, percent: 5 }] };
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        pricing: {
          currency: pricing.currency.toUpperCase(),
          pricingMode: pricing.pricingMode,
          marginPercent: Number(pricing.marginPercent) || 0,
          customizationFeeCents: parseMoneyToCents(pricing.customizationFee),
          personalizationCostCents: parseMoneyToCents(pricing.personalizationCost),
          sizeUpchargeCents: parseMoneyToCents(pricing.sizeUpcharge),
          shippingCents: parseMoneyToCents(pricing.shipping),
          freeShippingThresholdCents: parseMoneyToCents(pricing.freeShippingThreshold),
          taxPercent: Number(pricing.taxPercent) || 0,
          volumeDiscounts: pricing.volumeDiscounts,
        },
        fulfillment,
      };
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || "No se pudieron guardar los ajustes.");
      toast.success("Ajustes guardados. Se aplican inmediatamente.");
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Error inesperado.");
      toast.error(saveError instanceof Error ? saveError.message : "Error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3 text-xs text-red-300">{error}</div>}

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr] xl:items-start">
        <div className="space-y-5">
          <section className="panel">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><CircleDollarSign className="h-4 w-4 text-volt" /> Precios y márgenes</h2>
            <p className="mt-1 text-[11px] leading-5 text-zinc-500">
              El modo de catálogo respeta el precio de venta de cada producto. El modo coste + margen recalcula el precio a partir del coste de producción y el margen global.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="pricingMode">Modo de precio</label>
                <select id="pricingMode" value={pricing.pricingMode} onChange={(event) => updatePricing("pricingMode", event.target.value as "catalog" | "cost_plus")} className="select text-xs">
                  <option value="catalog">Catálogo · precio fijado por producto</option>
                  <option value="cost_plus">Coste + margen · precio automático</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="marginPercent">Margen global (%)</label>
                <input id="marginPercent" type="number" min={0} max={500} step="0.5" value={pricing.marginPercent} onChange={(event) => updatePricing("marginPercent", event.target.value)} className="input text-xs" />
              </div>
              <div>
                <label className="label" htmlFor="currency">Moneda</label>
                <select id="currency" value={pricing.currency} onChange={(event) => updatePricing("currency", event.target.value)} className="select text-xs">
                  <option value="EUR">EUR · Euro</option>
                  <option value="USD">USD · Dólar</option>
                  <option value="GBP">GBP · Libra</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="taxPercent">IVA / impuesto (%)</label>
                <input id="taxPercent" type="number" min={0} max={50} step="0.5" value={pricing.taxPercent} onChange={(event) => updatePricing("taxPercent", event.target.value)} className="input text-xs" />
              </div>
            </div>
          </section>

          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Personalización y envío</h2>
            <p className="mt-1 text-[11px] text-zinc-500">Estos importes se suman por prenda o por pedido en el configurador y en el checkout.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="customizationFee">Suplemento de diseño (EUR por prenda)</label>
                <input id="customizationFee" value={pricing.customizationFee} onChange={(event) => updatePricing("customizationFee", event.target.value)} className="input text-xs" inputMode="decimal" />
                <p className="mt-1 text-[9px] text-zinc-600">Precio cobrado al cliente cuando personaliza.</p>
              </div>
              <div>
                <label className="label" htmlFor="personalizationCost">Coste de personalización (EUR)</label>
                <input id="personalizationCost" value={pricing.personalizationCost} onChange={(event) => updatePricing("personalizationCost", event.target.value)} className="input text-xs" inputMode="decimal" />
                <p className="mt-1 text-[9px] text-zinc-600">Coste interno usado para calcular el beneficio.</p>
              </div>
              <div>
                <label className="label" htmlFor="sizeUpcharge">Suplemento tallas grandes (EUR)</label>
                <input id="sizeUpcharge" value={pricing.sizeUpcharge} onChange={(event) => updatePricing("sizeUpcharge", event.target.value)} className="input text-xs" inputMode="decimal" />
              </div>
              <div>
                <label className="label" htmlFor="shipping">Envío estándar (EUR)</label>
                <input id="shipping" value={pricing.shipping} onChange={(event) => updatePricing("shipping", event.target.value)} className="input text-xs" inputMode="decimal" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="freeShippingThreshold">Envío gratis a partir de (EUR)</label>
                <input id="freeShippingThreshold" value={pricing.freeShippingThreshold} onChange={(event) => updatePricing("freeShippingThreshold", event.target.value)} className="input text-xs" inputMode="decimal" />
                <p className="mt-1 text-[9px] text-zinc-600">Indica 0 para desactivar el envío gratuito por importe.</p>
              </div>
            </div>
          </section>

          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Descuentos por volumen</h2>
            <p className="mt-1 text-[11px] text-zinc-500">Se aplica el mejor descuento según el número total de unidades del pedido.</p>
            <div className="mt-4 space-y-2">
              {pricing.volumeDiscounts.map((discount, index) => (
                <div key={index} className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="label">Desde (unidades)</label>
                    <input type="number" min={2} max={1000} value={discount.minQty} onChange={(event) => updateDiscount(index, { minQty: Number(event.target.value) })} className="input text-xs" />
                  </div>
                  <div className="flex-1">
                    <label className="label">Descuento (%)</label>
                    <input type="number" min={0} max={80} step="0.5" value={discount.percent} onChange={(event) => updateDiscount(index, { percent: Number(event.target.value) })} className="input text-xs" />
                  </div>
                  <button type="button" onClick={() => updatePricing("volumeDiscounts", pricing.volumeDiscounts.filter((_, position) => position !== index))} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-red-500/10 hover:text-red-300" aria-label="Eliminar descuento">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {pricing.volumeDiscounts.length === 0 && <p className="text-[11px] text-zinc-600">Sin descuentos por volumen activos.</p>}
            </div>
            <button type="button" onClick={addDiscount} className="btn-secondary btn-sm mt-3"><Plus className="h-3.5 w-3.5" /> Añadir tramo</button>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="panel">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><Truck className="h-4 w-4 text-volt" /> Producción</h2>
            <p className="mt-1 text-[11px] leading-5 text-zinc-500">Controla la creación automática de órdenes de producción al confirmar el pago.</p>

            <div className="mt-4 space-y-2">
              <button type="button" onClick={() => setFulfillment((previous) => ({ ...previous, autoFulfill: !previous.autoFulfill }))} className={cn("flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition", fulfillment.autoFulfill ? "border-volt/30 bg-volt/[0.05]" : "border-white/10 bg-white/[0.02]")}>
                <span>
                  <span className="block text-[11px] font-semibold text-white">Crear producción automáticamente</span>
                  <span className="mt-0.5 block text-[9px] leading-4 text-zinc-500">Al marcar un pedido como pagado se crea la orden de producción.</span>
                </span>
                <span className={cn("mt-0.5 h-5 w-9 shrink-0 rounded-full p-0.5 transition", fulfillment.autoFulfill ? "bg-volt" : "bg-white/15")}>
                  <span className={cn("block h-4 w-4 rounded-full bg-ink-950 transition", fulfillment.autoFulfill && "translate-x-4")} />
                </span>
              </button>

              <button type="button" onClick={() => setFulfillment((previous) => ({ ...previous, testMode: !previous.testMode }))} className={cn("flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition", fulfillment.testMode ? "border-amber-400/30 bg-amber-400/[0.05]" : "border-volt/30 bg-volt/[0.05]")}>
                <span>
                  <span className="block text-[11px] font-semibold text-white">Modo de pruebas de producción</span>
                  <span className="mt-0.5 block text-[9px] leading-4 text-zinc-500">Simula la orden y el envío sin contactar con Printful. Recomendado hasta validar el flujo.</span>
                </span>
                <span className={cn("mt-0.5 h-5 w-9 shrink-0 rounded-full p-0.5 transition", fulfillment.testMode ? "bg-amber-400" : "bg-volt")}>
                  <span className={cn("block h-4 w-4 rounded-full bg-ink-950 transition", !fulfillment.testMode && "translate-x-4")} />
                </span>
              </button>
            </div>

            {!printfulKeyConfigured && (
              <p className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] px-3 py-2 text-[9px] leading-4 text-amber-200/80">
                No hay <code>PRINTFUL_API_KEY</code>. Aunque desactives el modo de pruebas, las órdenes seguirán simularse hasta configurar la clave.
              </p>
            )}
            {printfulKeyConfigured && !fulfillment.testMode && (
              <p className="mt-3 rounded-xl border border-volt/20 bg-volt/[0.05] px-3 py-2 text-[9px] leading-4 text-volt/80">
                Producción real activada: los pedidos pagados se enviarán a Printful. Asegúrate de que las variantes están mapeadas.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold text-white"><ShieldCheck className="h-3.5 w-3.5 text-volt" /> Cómo se calcula</h2>
            <ul className="mt-2 space-y-1.5 text-[10px] leading-5 text-zinc-500">
              <li>Precio = base del producto + suplemento de talla + personalización.</li>
              <li>Se aplica el mejor descuento por volumen sobre el subtotal.</li>
              <li>Envío gratis si el subtotal con descuento supera el umbral.</li>
              <li>IVA calculado sobre subtotal + envío.</li>
              <li>Beneficio = subtotal con descuento − coste de producción.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold text-white"><Settings2 className="h-3.5 w-3.5 text-volt" /> Ejemplo</h2>
            <div className="mt-2 space-y-1 text-[10px] text-zinc-500">
              <div className="flex justify-between"><span>Prenda base</span><span className="text-zinc-300">29,90 €</span></div>
              <div className="flex justify-between"><span>Diseño</span><span className="text-zinc-300">{pricing.customizationFee} €</span></div>
              <div className="flex justify-between"><span>Envío</span><span className="text-zinc-300">{pricing.shipping} €</span></div>
              <div className="flex justify-between"><span>IVA</span><span className="text-zinc-300">{pricing.taxPercent} %</span></div>
            </div>
            <p className="mt-2 text-[9px] leading-4 text-zinc-600">Los importes finales se recalculan siempre en el servidor al crear el pedido.</p>
          </section>
        </aside>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-white/[0.07] pt-4">
        <button type="submit" disabled={saving} className="btn-primary btn-sm">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {saving ? "Guardando…" : "Guardar ajustes"}
        </button>
      </div>
    </form>
  );
}
