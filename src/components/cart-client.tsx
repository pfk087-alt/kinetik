"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { DesignPreview } from "@/components/design-preview";
import { calculateCartSummary, formatMoney } from "@/lib/pricing";
import type { PricingConfig } from "@/lib/pricing";
import { garmentUrl } from "@/lib/garments";
import { cn } from "@/lib/utils";

export function CartClient({ pricing }: { pricing: PricingConfig }) {
  const { items, hydrated, updateQuantity, removeItem, clear } = useCart();
  const router = useRouter();
  const summary = calculateCartSummary(items, pricing);

  const nextTier = [...pricing.volumeDiscounts]
    .sort((a, b) => a.minQty - b.minQty)
    .find((tier) => tier.minQty > summary.itemCount);
  const freeShippingRemaining = Math.max(0, pricing.freeShippingThresholdCents - (summary.subtotalCents - summary.discountCents));
  const freeShippingProgress = Math.min(
    100,
    ((summary.subtotalCents - summary.discountCents) / Math.max(1, pricing.freeShippingThresholdCents)) * 100,
  );

  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="skeleton h-36 rounded-3xl" />
          ))}
        </div>
        <div className="skeleton h-80 rounded-3xl" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="card mx-auto max-w-xl px-6 py-16 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-volt/[0.08] text-volt">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h2 className="display mt-6 text-2xl text-white">Tu carrito está vacío</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
          Explora la colección o abre el editor y crea una prenda única desde cero.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/shop" className="btn-primary">Ver catálogo <ArrowRight className="h-4 w-4" /></Link>
          <Link href="/customize" className="btn-secondary">Personalizar</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
      <div>
        <div className="mb-4 flex items-center justify-between">
          <span className="text-xs text-zinc-500">{summary.itemCount} {summary.itemCount === 1 ? "unidad" : "unidades"} · {items.length} {items.length === 1 ? "línea" : "líneas"}</span>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("¿Vaciar el carrito?")) clear();
            }}
            className="text-[11px] text-zinc-600 transition hover:text-red-400"
          >
            Vaciar carrito
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.key} className="card flex flex-col gap-4 p-4 sm:flex-row">
              <Link href={`/product/${item.slug}`} className="relative h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-gradient-to-b from-ink-800 to-ink-900 sm:h-36 sm:w-32">
                {item.design || item.printFiles ? (
                  <DesignPreview
                    category={item.category}
                    colorHex={item.colorHex}
                    design={item.design}
                    printFiles={item.printFiles}
                    className="h-full w-full"
                    imageClassName="p-1"
                  />
                ) : (
                  <img
                    src={garmentUrl(item.category, item.colorHex, "front")}
                    alt={item.name}
                    className="h-full w-full object-contain p-1"
                    draggable={false}
                  />
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/product/${item.slug}`} className="font-display text-sm font-semibold text-white hover:text-volt">
                      {item.name}
                    </Link>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {item.color} · Talla {item.size} · {item.model}
                    </p>
                    {item.personalized && (
                      <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-volt/20 bg-volt/[0.06] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-volt">
                        <Sparkles className="h-2.5 w-2.5" /> Personalizada
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-white">{formatMoney(item.unitPriceCents * item.quantity, pricing.currency)}</div>
                    <div className="text-[10px] text-zinc-600">{formatMoney(item.unitPriceCents, pricing.currency)} / ud.</div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03]">
                    <button type="button" onClick={() => updateQuantity(item.key, item.quantity - 1)} disabled={item.quantity <= 1} className="grid h-8 w-8 place-items-center text-zinc-400 disabled:opacity-30" aria-label="Reducir cantidad">
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-8 text-center text-xs font-semibold text-white">{item.quantity}</span>
                    <button type="button" onClick={() => updateQuantity(item.key, item.quantity + 1)} className="grid h-8 w-8 place-items-center text-zinc-400" aria-label="Aumentar cantidad">
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.fromEditor && item.slug && (
                      <Link href={`/design/${item.productId}`} onClick={() => {
                        try {
                          sessionStorage.setItem("kinetik:edit-draft", JSON.stringify({
                            createdAt: Date.now(),
                            productId: item.productId,
                            design: item.design,
                            quantity: item.quantity,
                            designId: item.designId,
                            printFiles: item.printFiles,
                          }));
                        } catch {
                          // sessionStorage puede no estar disponible en modo privado.
                        }
                      }} className="text-[10px] text-zinc-500 underline underline-offset-4 hover:text-volt">Editar</Link>
                    )}
                    <button type="button" onClick={() => removeItem(item.key)} className="inline-flex items-center gap-1 text-[10px] text-zinc-500 transition hover:text-red-400">
                      <Trash2 className="h-3 w-3" /> Quitar
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-2 text-zinc-400"><Truck className="h-3.5 w-3.5 text-volt" /> Envío gratis desde {formatMoney(pricing.freeShippingThresholdCents, pricing.currency)}</span>
            <span className="text-zinc-500">{summary.freeShipping ? "¡Conseguido!" : `Te faltan ${formatMoney(freeShippingRemaining, pricing.currency)}`}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className={cn("h-full rounded-full bg-volt transition-all", summary.freeShipping && "w-full")} style={{ width: `${freeShippingProgress}%` }} />
          </div>
          {nextTier && (
            <p className="mt-3 text-[10px] text-zinc-500">
              Añade {nextTier.minQty - summary.itemCount} ud. más y consigue un <span className="font-semibold text-volt">{nextTier.percent} % de descuento</span> por volumen.
            </p>
          )}
        </div>

        <Link href="/shop" className="mt-5 inline-flex items-center gap-2 text-xs text-zinc-400 transition hover:text-white">
          ← Seguir comprando
        </Link>
      </div>

      <aside className="panel lg:sticky lg:top-[128px]">
        <h2 className="font-display text-lg font-semibold text-white">Resumen del pedido</h2>
        <dl className="mt-5 space-y-2.5 text-xs">
          <div className="flex justify-between text-zinc-400"><dt>Subtotal</dt><dd>{formatMoney(summary.subtotalCents, pricing.currency)}</dd></div>
          {summary.discountCents > 0 && (
            <div className="flex justify-between text-volt"><dt>Descuento volumen ({summary.discountPercent} %)</dt><dd>−{formatMoney(summary.discountCents, pricing.currency)}</dd></div>
          )}
          <div className="flex justify-between text-zinc-400"><dt>Envío</dt><dd>{summary.freeShipping ? "Gratis" : formatMoney(summary.shippingCents, pricing.currency)}</dd></div>
          <div className="flex justify-between text-zinc-400"><dt>IVA ({pricing.taxPercent} %)</dt><dd>{formatMoney(summary.taxCents, pricing.currency)}</dd></div>
        </dl>
        <div className="mt-4 flex items-end justify-between border-t border-white/[0.08] pt-4">
          <span className="text-sm font-semibold text-white">Total</span>
          <span className="display text-2xl font-semibold text-white">{formatMoney(summary.totalCents, pricing.currency)}</span>
        </div>

        <button type="button" onClick={() => router.push("/checkout")} className="btn-primary mt-5 w-full py-3.5">
          Ir al checkout <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-zinc-600">
          <ShieldCheck className="h-3 w-3 text-volt" /> Pago seguro · Stripe · SSL
        </p>

        <div className="mt-5 space-y-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3 text-[10px] text-zinc-500">
          <p className="flex items-center gap-2"><Truck className="h-3 w-3 text-volt" /> Producción 2–4 días + envío 3–5 días</p>
          <p className="flex items-center gap-2"><ShieldCheck className="h-3 w-3 text-volt" /> Devolución 30 días (no personalizadas)</p>
        </div>
      </aside>
    </div>
  );
}
