import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi, jsonError, jsonOk, readJson } from "@/lib/api";
import { adminOrderUpdateSchema, zodMessage } from "@/lib/validation";
import { advanceTestFulfillment, ensureFulfillment, retryFulfillment, syncFulfillmentFromProvider } from "@/lib/fulfillment";
import { sendShippingNotification } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  const { id } = await params;

  const body = (await readJson(request)) as { action?: string; data?: unknown } | null;
  const action = body?.action || "update";

  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) return jsonError("Pedido no encontrado.", 404);

  try {
    if (action === "fulfill") {
      const result = await ensureFulfillment(id);
      return jsonOk({ message: result.message, testMode: result.testMode });
    }

    if (action === "advance-test") {
      const result = await advanceTestFulfillment(id);
      return jsonOk({ message: result.message });
    }

    if (action === "sync") {
      const result = await syncFulfillmentFromProvider(id);
      return jsonOk({ message: result.message });
    }

    if (action === "retry") {
      const result = await retryFulfillment(id);
      return jsonOk({ message: result.message });
    }

    if (action === "update") {
      const parsed = adminOrderUpdateSchema.safeParse(body?.data);
      if (!parsed.success) return jsonError(zodMessage(parsed.error), 422);
      const { status, notes, trackingNumber, trackingUrl, carrier } = parsed.data;

      if (status && !["PENDING", "PAID", "IN_PRODUCTION", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"].includes(status)) {
        return jsonError("Estado no válido.", 422);
      }

      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id },
          data: {
            ...(status ? { status } : {}),
            ...(notes !== undefined ? { notes } : {}),
          },
        });
        if (status && status !== order.status) {
          await tx.orderEvent.create({
            data: { orderId: id, status, message: `Estado actualizado manualmente por ${auth.session.email}.` },
          });
        }
        if (trackingNumber !== undefined || trackingUrl !== undefined || carrier !== undefined) {
          const fulfillment = await tx.fulfillment.findFirst({ where: { orderId: id }, orderBy: { createdAt: "desc" } });
          if (fulfillment) {
            await tx.fulfillment.update({
              where: { id: fulfillment.id },
              data: {
                ...(trackingNumber !== undefined ? { trackingNumber: trackingNumber || null } : {}),
                ...(trackingUrl !== undefined ? { trackingUrl: trackingUrl || null } : {}),
                ...(carrier !== undefined ? { carrier: carrier || null } : {}),
              },
            });
          }
        }
      });

      if (status === "SHIPPED" && order.status !== "SHIPPED") {
        const fulfillment = await prisma.fulfillment.findFirst({ where: { orderId: id }, orderBy: { createdAt: "desc" } });
        await sendShippingNotification(order, {
          number: trackingNumber || fulfillment?.trackingNumber || undefined,
          url: trackingUrl || fulfillment?.trackingUrl || undefined,
          carrier: carrier || fulfillment?.carrier || undefined,
        }).catch(() => undefined);
      }

      return jsonOk({ message: "Pedido actualizado." });
    }

    return jsonError("Acción no válida.", 400);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "No se pudo ejecutar la acción.", 500);
  }
}
