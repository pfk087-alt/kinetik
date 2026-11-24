import { randomUUID } from "crypto";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionWithUser } from "@/lib/auth";
import { designInputSchema, zodMessage } from "@/lib/validation";
import { normalizeDesignDocument, countLayers } from "@/lib/design";
import { jsonError, jsonOk, getClientIp, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { CATEGORY_KEYS } from "@/lib/constants";

export const runtime = "nodejs";

const ALLOWED_VIEW_KEYS = new Set(["front", "back", "leftSleeve", "rightSleeve"]);

function sanitizePrintFiles(input: Record<string, string> | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!input) return result;
  for (const [key, value] of Object.entries(input)) {
    if (!ALLOWED_VIEW_KEYS.has(key)) continue;
    if (typeof value !== "string" || value.length > 500) continue;
    if (!value.startsWith("/") && !/^https:\/\//i.test(value)) continue;
    result[key] = value;
  }
  return result;
}

export async function POST(request: NextRequest) {
  const limit = rateLimit(`design:${getClientIp(request)}`, 30, 60_000);
  if (!limit.ok) return jsonError("Demasiadas peticiones. Espera un momento.", 429);

  const body = await readJson(request);
  const parsed = designInputSchema.safeParse(body);
  if (!parsed.success) return jsonError(zodMessage(parsed.error), 422);

  const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } });
  if (!product || !product.active) return jsonError("Producto no disponible.", 404);

  const doc = normalizeDesignDocument(parsed.data.design);
  if (!doc) return jsonError("El diseño no es válido.", 422);
  if (!CATEGORY_KEYS.includes(doc.category)) return jsonError("Categoría de diseño no válida.", 422);
  if (countLayers(doc) === 0) return jsonError("Añade al menos un elemento antes de guardar.", 422);

  const session = await getSessionWithUser();
  const design = await prisma.design.create({
    data: {
      name: parsed.data.name.slice(0, 80),
      userId: session?.id ?? null,
      productId: product.id,
      accessToken: randomUUID(),
      data: JSON.stringify(doc),
      printFiles: JSON.stringify(sanitizePrintFiles(parsed.data.printFiles)),
      status: "DRAFT",
    },
  });

  return jsonOk({
    design: {
      id: design.id,
      accessToken: design.accessToken,
      name: design.name,
      printFiles: JSON.parse(design.printFiles || "{}"),
    },
  });
}
