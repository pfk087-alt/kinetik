import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPricingConfig } from "@/lib/settings";
import { resolveBasePriceCents } from "@/lib/pricing";
import { parseColors, parseStringArray } from "@/lib/orders";
import { CATEGORIES, type CategoryKey } from "@/lib/constants";
import { ProductConfigurator } from "@/components/product-configurator";
import { ProductCard } from "@/components/product-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) return { title: "Producto no encontrado" };
  return {
    title: `${product.name} — personalizar`,
    description: product.description.slice(0, 160),
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, pricing] = await Promise.all([
    prisma.product.findUnique({ where: { slug } }),
    getPricingConfig(),
  ]);

  if (!product || !product.active) notFound();

  const related = await prisma.product.findMany({
    where: { active: true, category: product.category, NOT: { id: product.id } },
    take: 3,
    orderBy: { sortOrder: "asc" },
  });
  const fallbackRelated =
    related.length > 0
      ? related
      : await prisma.product.findMany({ where: { active: true, NOT: { id: product.id } }, take: 3, orderBy: { featured: "desc" } });

  return (
    <div className="relative">
      <div className="absolute inset-x-0 top-0 h-[400px] hero-glow opacity-50" />
      <div className="container-x relative py-10 md:py-14">
        <ProductConfigurator
          pricing={pricing}
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name,
            category: product.category as CategoryKey,
            description: product.description,
            basePriceCents: resolveBasePriceCents(product, pricing),
            compareAtCents: product.compareAtCents,
            colors: parseColors(product.colors),
            sizes: parseStringArray(product.sizes),
            models: parseStringArray(product.models),
            features: parseStringArray(product.features),
            badge: product.badge,
          }}
        />

        <section className="mt-16 border-t border-white/[0.07] pt-10">
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                title: "Hecho para durar",
                text: "Tejidos técnicos seleccionados por su resistencia, elasticidad y transpirabilidad. Impresión integrada que no se agrieta con el uso.",
              },
              {
                title: "Tu diseño, protegido",
                text: "Conservamos el archivo original que subes y generamos un archivo de producción independiente a 300 DPI para el proveedor.",
              },
              {
                title: "Producido bajo demanda",
                text: "Fabricamos solo cuando compras. Esto reduce excedentes y permite ofrecer cualquier diseño sin mínimos de pedido.",
              },
            ].map((item) => (
              <div key={item.title}>
                <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-xs leading-6 text-zinc-500">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {fallbackRelated.length > 0 && (
          <section className="mt-16">
            <div className="flex items-end justify-between">
              <div>
                <div className="eyebrow">Completa el look</div>
                <h2 className="display mt-2 text-3xl text-white md:text-4xl">
                  También te puede gustar
                </h2>
              </div>
              <Link href={`/shop?category=${product.category}`} className="btn-secondary btn-sm hidden sm:inline-flex">
                Ver categoría <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {fallbackRelated.map((item, index) => (
                <ProductCard
                  key={item.id}
                  index={index}
                  product={{
                    id: item.id,
                    slug: item.slug,
                    name: item.name,
                    category: item.category as CategoryKey,
                    badge: item.badge,
                    primaryColor: item.primaryColor,
                    colors: parseColors(item.colors),
                    priceCents: resolveBasePriceCents(item, pricing),
                    compareAtCents: item.compareAtCents,
                    customizable: item.customizable,
                    currency: pricing.currency,
                  }}
                />
              ))}
            </div>
            <div className="mt-5 sm:hidden">
              <Link href={`/shop?category=${product.category}`} className="btn-secondary btn-sm w-full">
                Ver categoría {CATEGORIES.find((c) => c.key === product.category)?.short}
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
