"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ChevronRight, Minus, Plus, Ruler, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { garmentUrl } from "@/lib/garments";
import { DESIGN_SURCHARGE_NOTE } from "@/lib/editor-constants";
import { formatMoney, isLargeSize, type PricingConfig } from "@/lib/pricing";
import type { CategoryKey, GarmentView } from "@/lib/constants";
import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface ConfiguratorProduct {
  id: string;
  slug: string;
  name: string;
  category: CategoryKey;
  description: string;
  basePriceCents: number;
  compareAtCents: number | null;
  colors: Array<{ name: string; hex: string }>;
  sizes: string[];
  models: string[];
  features: string[];
  badge: string | null;
}

export function ProductConfigurator({ product, pricing }: { product: ConfiguratorProduct; pricing: PricingConfig }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [color, setColor] = useState(product.colors[0]);
  const [size, setSize] = useState(product.sizes.includes("M") ? "M" : product.sizes[0]);
  const [model, setModel] = useState(product.models[0]);
  const [quantity, setQuantity] = useState(1);
  const [mode, setMode] = useState<"none" | "print">("print");
  const [view, setView] = useState<GarmentView>("front");

  const category = CATEGORIES.find((c) => c.key === product.category);

  const price = useMemo(() => {
    const sizeUp = isLargeSize(size) ? pricing.sizeUpchargeCents : 0;
    const personalization = mode === "print" ? pricing.customizationFeeCents : 0;
    return {
      sizeUp,
      personalization,
      unit: product.basePriceCents + sizeUp + personalization,
    };
  }, [mode, pricing, product.basePriceCents, size]);

  const editorHref = `/design/${product.id}?${new URLSearchParams({
    size,
    color: color.name,
    hex: color.hex,
    model,
    qty: String(quantity),
  }).toString()}`;

  function addToCart(personalized = false) {
    const unit = product.basePriceCents + price.sizeUp + (personalized ? pricing.customizationFeeCents : 0);
    addItem({
      key: `${product.id}-${Date.now()}`,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      imageColor: color.hex,
      unitPriceCents: unit,
      quantity,
      size,
      color: color.name,
      colorHex: color.hex,
      model,
      personalized,
      design: null,
      fromEditor: false,
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
      {/* GALLERY */}
      <div className="lg:sticky lg:top-[128px]">
        <div className="relative overflow-hidden rounded-[32px] border border-white/[0.08] bg-gradient-to-b from-ink-800 to-ink-950">
          <div className="absolute inset-0 grid-lines opacity-30" />
          <div className="absolute left-5 top-5 z-10 flex flex-col gap-2">
            {product.badge && <span className="badge border-volt/30 bg-volt/10 text-volt">{product.badge}</span>}
            <span className="badge border-white/10 bg-ink-950/60 text-zinc-400 backdrop-blur">300 DPI</span>
          </div>
          <div className="relative aspect-[4/5]">
            <img
              src={garmentUrl(product.category, color.hex, view)}
              alt={`${product.name} en ${color.name}`}
              className="absolute inset-0 h-full w-full object-contain p-4 transition-transform duration-500"
              draggable={false}
            />
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between">
              <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-ink-950/75 p-1.5 backdrop-blur">
                {(["front", "back"] as GarmentView[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition",
                      view === v ? "bg-volt text-ink-950" : "text-zinc-400 hover:text-white",
                    )}
                  >
                    {v === "front" ? "Delantera" : "Trasera"}
                  </button>
                ))}
              </div>
              <span className="rounded-full border border-white/10 bg-ink-950/75 px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] text-zinc-400 backdrop-blur">
                {category?.short}
              </span>
            </div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { icon: Truck, title: "Envío 5–8 días", text: "Con seguimiento" },
            { icon: ShieldCheck, title: "Pago seguro", text: "Stripe · SSL" },
            { icon: Sparkles, title: "Bajo demanda", text: "Sin stock" },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 text-center">
              <item.icon className="mx-auto h-4 w-4 text-volt" />
              <div className="mt-2 text-[10px] font-semibold text-white">{item.title}</div>
              <div className="text-[9px] text-zinc-600">{item.text}</div>
            </div>
          ))}
        </div>
      </div>

      {/* DETAILS */}
      <div>
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-zinc-500">
          <Link href="/shop" className="hover:text-white">Tienda</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/shop?category=${product.category}`} className="hover:text-white">{category?.short}</Link>
        </div>
        <h1 className="display mt-4 text-4xl leading-[1.02] text-white md:text-5xl">{product.name}</h1>
        <div className="mt-3 flex items-baseline gap-3">
          <span className="text-2xl font-semibold text-white">{formatMoney(price.unit, pricing.currency)}</span>
          {product.compareAtCents && product.compareAtCents > product.basePriceCents && (
            <span className="text-sm text-zinc-600 line-through">{formatMoney(product.compareAtCents, pricing.currency)}</span>
          )}
          <span className="text-[11px] text-zinc-500">IVA no incluido</span>
        </div>
        <p className="mt-5 text-sm leading-7 text-zinc-400">{product.description}</p>

        <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {product.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-[11px] text-zinc-400">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-volt" /> {feature}
            </li>
          ))}
        </ul>

        <div className="mt-8 space-y-7 border-t border-white/[0.08] pt-7">
          {/* COLOR */}
          <div>
            <div className="flex items-center justify-between">
              <span className="label mb-0">Color</span>
              <span className="text-[11px] text-zinc-400">{color.name}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {product.colors.map((option) => (
                <button
                  key={option.name}
                  type="button"
                  onClick={() => setColor(option)}
                  aria-label={`Color ${option.name}`}
                  className={cn(
                    "relative grid h-9 w-9 place-items-center rounded-full border-2 transition",
                    color.name === option.name ? "border-volt" : "border-white/15 hover:border-white/40",
                  )}
                >
                  <span className="h-6 w-6 rounded-full border border-black/20" style={{ backgroundColor: option.hex }} />
                  {color.name === option.name && (
                    <Check className={cn("absolute h-3.5 w-3.5", isLight(option.hex) ? "text-ink-950" : "text-white")} />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* SIZE */}
          <div>
            <div className="flex items-center justify-between">
              <span className="label mb-0">Talla</span>
              <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500"><Ruler className="h-3 w-3" /> Guía de tallas</span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {product.sizes.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSize(option)}
                  className={cn(
                    "rounded-xl border py-2.5 text-xs font-semibold transition",
                    size === option
                      ? "border-volt bg-volt text-ink-950"
                      : "border-white/10 bg-white/[0.02] text-zinc-300 hover:border-white/30",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            {isLargeSize(size) && (
              <p className="mt-2 text-[10px] text-zinc-500">Las tallas 2XL y 3XL incluyen un suplemento de {formatMoney(pricing.sizeUpchargeCents, pricing.currency)}.</p>
            )}
          </div>

          {/* MODEL */}
          <div>
            <span className="label">Modelo / corte</span>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.models.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setModel(option)}
                  className={cn("chip", model === option && "chip-active")}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* PERSONALIZATION */}
          <div>
            <span className="label">Tipo de personalización</span>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("none")}
                className={cn(
                  "rounded-2xl border p-4 text-left transition",
                  mode === "none" ? "border-volt bg-volt/[0.06]" : "border-white/10 hover:border-white/25",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Sin personalizar</span>
                  <span className="text-[10px] text-zinc-500">Base</span>
                </div>
                <p className="mt-1.5 text-[10px] leading-4 text-zinc-500">Prenda lisa del catálogo, lista para llevar.</p>
              </button>
              <button
                type="button"
                onClick={() => setMode("print")}
                className={cn(
                  "rounded-2xl border p-4 text-left transition",
                  mode === "print" ? "border-volt bg-volt/[0.06]" : "border-white/10 hover:border-white/25",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Personalizada</span>
                  <span className="text-[10px] text-volt">+{formatMoney(pricing.customizationFeeCents, pricing.currency)}</span>
                </div>
                <p className="mt-1.5 text-[10px] leading-4 text-zinc-500">Añade logo, textos y colores en el editor visual.</p>
              </button>
            </div>
            <p className="mt-2 text-[10px] leading-4 text-zinc-600">{DESIGN_SURCHARGE_NOTE}</p>
          </div>

          {/* QUANTITY */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="label">Cantidad</span>
              <div className="mt-2 inline-flex items-center rounded-full border border-white/10 bg-white/[0.03]">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-10 w-10 place-items-center text-zinc-400 hover:text-white" aria-label="Reducir cantidad">
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold text-white">{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => Math.min(100, q + 1))} className="grid h-10 w-10 place-items-center text-zinc-400 hover:text-white" aria-label="Aumentar cantidad">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Total</div>
              <div className="text-xl font-semibold text-white">{formatMoney(price.unit * quantity, pricing.currency)}</div>
              {quantity >= 5 && <div className="text-[10px] text-volt">Descuento por volumen aplicado en el carrito</div>}
            </div>
          </div>

          {/* ACTIONS */}
          <div className="space-y-3">
            {mode === "print" ? (
              <button type="button" onClick={() => router.push(editorHref)} className="btn-primary w-full py-4">
                Abrir editor y personalizar <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" onClick={() => addToCart(false)} className="btn-primary w-full py-4">
                Añadir al carrito · {formatMoney(price.unit * quantity, pricing.currency)}
              </button>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => addToCart(false)} className="btn-secondary py-3 text-xs">
                Añadir sin personalizar
              </button>
              <Link href={editorHref} className="btn-secondary py-3 text-xs">
                Solo diseñar
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-[11px] leading-5 text-zinc-500">
            <span className="font-semibold text-zinc-300">Fabricación bajo demanda.</span> Producimos tu prenda al
            confirmar el pedido. Plazo estimado: 2–4 días de producción + 3–5 días de envío. Devolución de 30 días en
            prendas sin personalizar; las personalizadas solo se reemplazan por defecto de fabricación.
          </div>
        </div>
      </div>
    </div>
  );
}

function isLight(hex: string) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}
