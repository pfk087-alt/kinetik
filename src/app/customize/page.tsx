import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Palette, Sparkles, Upload } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CATEGORIES, type CategoryKey } from "@/lib/constants";
import { parseColors } from "@/lib/orders";
import { getPricingConfig } from "@/lib/settings";
import { resolveBasePriceCents, formatMoney } from "@/lib/pricing";
import { garmentUrl } from "@/lib/garments";

export const metadata: Metadata = {
  title: "Personaliza tu ropa deportiva",
  description: "Elige una prenda base y abre el editor visual: sube tu logo, añade textos y previsualiza en tiempo real.",
};

export const dynamic = "force-dynamic";

export default async function CustomizePage() {
  const [products, pricing] = await Promise.all([
    prisma.product.findMany({ where: { active: true, customizable: true }, orderBy: [{ featured: "desc" }, { sortOrder: "asc" }] }),
    getPricingConfig(),
  ]);

  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 h-[500px] hero-glow" />
      <div className="container-x relative py-12 md:py-16">
        <div className="max-w-3xl">
          <div className="eyebrow">Editor KINETIK</div>
          <h1 className="display mt-3 text-4xl leading-[0.98] text-white md:text-6xl">
            Elige el lienzo.
            <br />
            <span className="text-stroke">Nosotros ponemos el resto.</span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-zinc-400">
            Selecciona una prenda base para abrir el editor visual. Sube logos, añade textos, cambia colores y
            colócalo todo en delantera, trasera y mangas. Verás el resultado en tiempo real.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { icon: Upload, title: "PNG · JPG · SVG", text: "Hasta 20 MB por archivo" },
            { icon: Palette, title: "Colores y capas", text: "Control total del diseño" },
            { icon: Sparkles, title: "300 DPI", text: "Archivo de producción automático" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-volt/[0.08] text-volt"><item.icon className="h-4 w-4" /></div>
              <div>
                <div className="text-xs font-semibold text-white">{item.title}</div>
                <div className="text-[10px] text-zinc-500">{item.text}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const colors = parseColors(product.colors);
            const category = CATEGORIES.find((c) => c.key === product.category);
            return (
              <Link
                key={product.id}
                href={`/design/${product.id}`}
                className="group overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-ink-800 to-ink-900 transition hover:border-volt/30"
              >
                <div className="relative aspect-[4/3]">
                  <span className="absolute left-4 top-4 z-10 badge border-white/10 bg-ink-950/60 text-zinc-400 backdrop-blur">{category?.short}</span>
                  <img
                    src={garmentUrl(product.category as CategoryKey, colors[0]?.hex ?? product.primaryColor, "front")}
                    alt={product.name}
                    className="absolute inset-0 h-full w-full object-contain p-4 transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-white">{product.name}</h2>
                      <div className="mt-0.5 text-[11px] text-zinc-500">Desde {formatMoney(resolveBasePriceCents(product, pricing) + pricing.customizationFeeCents)}</div>
                    </div>
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-volt text-ink-950 transition group-hover:scale-110">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {products.length === 0 && (
          <div className="card mt-10 p-12 text-center text-sm text-zinc-500">
            No hay prendas personalizables disponibles. Añade productos desde el panel de administración.
          </div>
        )}
      </div>
    </div>
  );
}
