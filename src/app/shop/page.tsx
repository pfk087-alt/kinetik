import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPricingConfig } from "@/lib/settings";
import { resolveBasePriceCents } from "@/lib/pricing";
import { CATEGORIES, CATEGORY_KEYS, type CategoryKey } from "@/lib/constants";
import { parseColors } from "@/lib/orders";
import { ProductCard } from "@/components/product-card";
import { ShopControls } from "@/components/shop-controls";

export const metadata: Metadata = {
  title: "Catálogo de ropa deportiva personalizada",
  description: "Camisetas técnicas, compression, sudaderas, shorts, leggings y equipaciones listas para personalizar.",
};

export const dynamic = "force-dynamic";

const validSorts = ["featured", "newest", "price-asc", "price-desc", "name"] as const;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const categoryParam = params.category && CATEGORY_KEYS.includes(params.category as CategoryKey) ? (params.category as CategoryKey) : null;
  const q = (params.q ?? "").trim().slice(0, 80);
  const sort = validSorts.includes((params.sort ?? "") as (typeof validSorts)[number]) ? params.sort ?? "featured" : "featured";

  const orderBy =
    sort === "newest"
      ? [{ createdAt: "desc" as const }]
      : sort === "price-asc"
        ? [{ basePriceCents: "asc" as const }]
        : sort === "price-desc"
          ? [{ basePriceCents: "desc" as const }]
          : sort === "name"
            ? [{ name: "asc" as const }]
            : [{ featured: "desc" as const }, { sortOrder: "asc" as const }];

  const [products, pricing] = await Promise.all([
    prisma.product.findMany({
      where: {
        active: true,
        ...(categoryParam ? { category: categoryParam } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { description: { contains: q } },
                { category: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy,
    }),
    getPricingConfig(),
  ]);

  const selectedCategory = CATEGORIES.find((c) => c.key === categoryParam);
  const cards = products.map((product, index) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category as CategoryKey,
    badge: product.badge,
    primaryColor: product.primaryColor,
    colors: parseColors(product.colors),
    priceCents: resolveBasePriceCents(product, pricing),
    compareAtCents: product.compareAtCents,
    customizable: product.customizable,
    currency: pricing.currency,
    index,
  }));

  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 h-[420px] hero-glow opacity-60" />
      <div className="container-x relative py-12 md:py-16">
        <nav className="flex items-center gap-2 text-[11px] text-zinc-500">
          <Link href="/" className="hover:text-white">Inicio</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-white">Tienda</Link>
          {selectedCategory && (
            <>
              <span>/</span>
              <span className="text-zinc-300">{selectedCategory.short}</span>
            </>
          )}
        </nav>

        <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="eyebrow">Colección 2026</div>
            <h1 className="display mt-3 max-w-3xl text-4xl leading-[0.98] text-white md:text-6xl">
              {selectedCategory ? selectedCategory.label : "Rendimiento, a tu manera."}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-400">
              {selectedCategory
                ? selectedCategory.description
                : "Prendas técnicas de producción premium, listas para recibir tu diseño. Elige una base y hazla tuya."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="badge border-white/10 bg-white/[0.04] text-zinc-400">
              <Sparkles className="h-3 w-3 text-volt" /> {products.length} {products.length === 1 ? "prenda" : "prendas"}
            </span>
            <Link href="/customize" className="btn-primary btn-sm">
              Personalizar
            </Link>
          </div>
        </div>

        <div className="mt-9 flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
          <Link href="/shop" className={`chip shrink-0 ${!categoryParam ? "chip-active" : ""}`}>
            Todo
          </Link>
          {CATEGORIES.map((category) => (
            <Link
              key={category.key}
              href={`/shop?category=${category.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`chip shrink-0 ${categoryParam === category.key ? "chip-active" : ""}`}
            >
              {category.short}
            </Link>
          ))}
        </div>

        <div className="mt-6 border-t border-white/[0.07] pt-5">
          <ShopControls />
        </div>

        {cards.length === 0 ? (
          <div className="card mt-10 flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-white/[0.04] text-zinc-500">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-xl font-semibold text-white">No encontramos esa prenda</h2>
            <p className="mt-2 max-w-sm text-sm text-zinc-500">
              Prueba con otra búsqueda o vuelve a ver la colección completa. También puedes diseñar desde cero.
            </p>
            <div className="mt-6 flex gap-3">
              <Link href="/shop" className="btn-secondary btn-sm"><ArrowLeft className="h-3.5 w-3.5" /> Ver todo</Link>
              <Link href="/customize" className="btn-primary btn-sm">Diseñar ahora</Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cards.map((product) => (
              <ProductCard key={product.id} product={product} index={product.index} />
            ))}
          </div>
        )}

        <div className="mt-16 grid gap-4 rounded-3xl border border-white/[0.07] bg-ink-900/50 p-6 md:grid-cols-3 md:p-8">
          {[
            ["Fabricación bajo demanda", "Cada prenda se produce al confirmar el pedido. Sin stock ni mínimos."],
            ["Impresión 300 DPI", "Archivos de producción generados automáticamente desde el editor."],
            ["Envío con seguimiento", "Producción europea y entrega global con tracking incluido."],
          ].map(([title, text]) => (
            <div key={title}>
              <div className="font-display text-sm font-semibold text-white">{title}</div>
              <p className="mt-1 text-xs leading-5 text-zinc-500">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
