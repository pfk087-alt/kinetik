import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPricingConfig } from "@/lib/settings";
import { adminParse } from "@/lib/admin";
import { ProductForm, type ProductFormValues } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Editar producto · Admin" };
export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, pricing] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    getPricingConfig(),
  ]);
  if (!product) notFound();

  const values: ProductFormValues = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    category: product.category,
    basePriceCents: product.basePriceCents,
    costCents: product.costCents,
    compareAtCents: product.compareAtCents,
    primaryColor: product.primaryColor,
    colors: adminParse(product.colors, [{ name: "Negro", hex: "#0B0F14" }]),
    sizes: adminParse(product.sizes, ["S", "M", "L", "XL"]),
    models: adminParse(product.models, ["Regular"]),
    features: adminParse(product.features, []),
    badge: product.badge,
    customizable: product.customizable,
    active: product.active,
    featured: product.featured,
    providerKey: product.providerKey,
    providerProductId: product.providerProductId,
    providerVariants: adminParse(product.providerVariants, {}),
    sortOrder: product.sortOrder,
  };

  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">Catálogo · Edición</div>
        <h1 className="display mt-2 text-3xl text-white md:text-4xl">{product.name}</h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
          Los cambios de precio y disponibilidad se reflejan inmediatamente en la tienda y en el configurador.
        </p>
      </header>
      <ProductForm mode="edit" initialProduct={values} marginPercent={pricing.marginPercent} />
    </div>
  );
}
