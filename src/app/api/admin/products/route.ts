import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi, jsonError, jsonOk, readJson } from "@/lib/api";
import { productInputSchema, zodMessage } from "@/lib/validation";

export const runtime = "nodejs";

function toProductData(input: ReturnType<typeof productInputSchema.parse>) {
  return {
    name: input.name,
    slug: input.slug,
    description: input.description,
    category: input.category,
    basePriceCents: input.basePriceCents,
    costCents: input.costCents,
    compareAtCents: input.compareAtCents ?? null,
    primaryColor: input.primaryColor,
    colors: JSON.stringify(input.colors),
    sizes: JSON.stringify(input.sizes),
    models: JSON.stringify(input.models),
    features: JSON.stringify(input.features),
    badge: input.badge || null,
    customizable: input.customizable,
    active: input.active,
    featured: input.featured,
    providerKey: input.providerKey,
    providerProductId: input.providerProductId || null,
    providerVariants: JSON.stringify(input.providerVariants),
    sortOrder: input.sortOrder,
  };
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = productInputSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(zodMessage(parsed.error), 422);

  const slugTaken = await prisma.product.findUnique({ where: { slug: parsed.data.slug } });
  if (slugTaken) return jsonError("Ya existe un producto con ese slug.", 409);

  const product = await prisma.product.create({ data: toProductData(parsed.data) });
  return jsonOk({ product });
}
