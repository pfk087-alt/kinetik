import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPricingConfig } from "@/lib/settings";
import { resolveBasePriceCents } from "@/lib/pricing";
import { parseColors, parseStringArray } from "@/lib/orders";
import type { CategoryKey } from "@/lib/constants";
import { normalizeHex } from "@/lib/garments";
import { DesignEditorLoader } from "@/components/design-editor/design-editor-loader";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ productId: string }> }): Promise<Metadata> {
  const { productId } = await params;
  const product = await prisma.product.findUnique({ where: { id: productId } });
  return {
    title: product ? `Diseñar ${product.name}` : "Editor de diseño",
    description: "Personaliza tu prenda en tiempo real: logos, textos, colores y vistas de impresión.",
  };
}

export default async function DesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { productId } = await params;
  const query = await searchParams;
  const [product, pricing] = await Promise.all([
    prisma.product.findUnique({ where: { id: productId } }),
    getPricingConfig(),
  ]);

  if (!product || !product.active) notFound();
  if (!product.customizable) notFound();

  const colors = parseColors(product.colors);
  const sizes = parseStringArray(product.sizes);
  const models = parseStringArray(product.models);

  const requestedColorName = typeof query.color === "string" ? query.color : "";
  const requestedHex = typeof query.hex === "string" ? normalizeHex(query.hex, "") : "";
  const matchedColor =
    colors.find((color) => color.name === requestedColorName) ??
    (requestedHex ? colors.find((color) => normalizeHex(color.hex) === requestedHex) : undefined) ??
    colors[0] ?? { name: "Negro", hex: "#0B0F14" };

  const requestedSize = typeof query.size === "string" ? query.size : "M";
  const size = sizes.includes(requestedSize) ? requestedSize : sizes.includes("M") ? "M" : sizes[0] ?? "M";

  const requestedModel = typeof query.model === "string" ? query.model : "";
  const model = models.includes(requestedModel) ? requestedModel : models[0] ?? "Regular";

  const requestedQty = Number(typeof query.qty === "string" ? query.qty : 1);
  const quantity = Number.isFinite(requestedQty) ? Math.max(1, Math.min(100, Math.floor(requestedQty))) : 1;

  return (
    <DesignEditorLoader
      pricing={pricing}
      initial={{
        size,
        colorHex: matchedColor.hex,
        colorName: matchedColor.name,
        model,
        quantity,
      }}
      product={{
        id: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category as CategoryKey,
        basePriceCents: resolveBasePriceCents(product, pricing),
        colors,
        sizes,
        models,
      }}
    />
  );
}
