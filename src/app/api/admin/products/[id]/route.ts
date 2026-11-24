import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi, jsonError, jsonOk, readJson } from "@/lib/api";
import { productInputSchema, zodMessage } from "@/lib/validation";

export const runtime = "nodejs";

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  const { id } = await params;

  const parsed = productInputSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(zodMessage(parsed.error), 422);

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return jsonError("Producto no encontrado.", 404);

  const slugTaken = await prisma.product.findFirst({ where: { slug: parsed.data.slug, NOT: { id } } });
  if (slugTaken) return jsonError("Ya existe otro producto con ese slug.", 409);

  const input = parsed.data;
  const product = await prisma.product.update({
    where: { id },
    data: {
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
    },
  });
  return jsonOk({ product });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  const { id } = await params;

  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return jsonError("Producto no encontrado.", 404);

  const referenced = await prisma.orderItem.count({ where: { productId: id } });
  if (referenced > 0) {
    const archived = await prisma.product.update({ where: { id }, data: { active: false, featured: false } });
    return jsonOk({ archived: true, product: archived, message: "Producto archivado (tiene pedidos asociados, no se elimina para conservar el historial)." });
  }

  await prisma.design.deleteMany({ where: { productId: id } });
  await prisma.product.delete({ where: { id } });
  return jsonOk({ deleted: true, message: "Producto eliminado." });
}
