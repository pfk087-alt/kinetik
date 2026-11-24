import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionWithUser } from "@/lib/auth";
import { canAccessOrder } from "@/lib/orders";
import { createStripeCheckoutSession } from "@/lib/stripe";
import { stripeConfigured, testPaymentsAllowed } from "@/lib/settings";
import { jsonError, jsonOk, getClientIp, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * Reanuda el pago de un pedido pendiente. Sirve tanto para el modo de prueba
 * como para Stripe: si el usuario cancela, la sesión caduca o el webhook llega
 * tarde, puede volver a pagar el mismo pedido sin crear uno duplicado.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const limit = rateLimit(`pay:${getClientIp(request)}`, 15, 60_000);
  if (!limit.ok) return jsonError("Demasiados intentos. Espera un momento.", 429);

  const body = (await readJson(request)) as { token?: string } | null;
  const [session, order] = await Promise.all([
    getSessionWithUser(),
    prisma.order.findUnique({ where: { orderNumber }, include: { items: true } }),
  ]);

  // Mismo mensaje para pedido inexistente y sin acceso: no filtrar datos.
  if (!order || !canAccessOrder(order, body?.token ?? null, session)) {
    return jsonError("Pedido no encontrado o sin acceso.", 404);
  }

  if (order.paymentStatus === "PAID") {
    return jsonError("Este pedido ya está pagado.", 409);
  }
  if (["CANCELLED", "REFUNDED"].includes(order.status) || order.paymentStatus === "REFUNDED") {
    return jsonError("Este pedido no se puede pagar.", 409);
  }

  if (testPaymentsAllowed()) {
    return jsonOk({
      paymentUrl: `/checkout/pay/${order.orderNumber}?token=${order.accessToken}`,
      provider: "test",
      testMode: true,
    });
  }

  if (!stripeConfigured()) {
    return jsonError("No hay una pasarela de pago configurada. Contacta con soporte.", 503);
  }

  try {
    const checkout = await createStripeCheckoutSession(order);
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: checkout.sessionId, paymentProvider: "stripe" },
    });
    return jsonOk({ paymentUrl: checkout.url, provider: "stripe", testMode: false });
  } catch (error) {
    console.error("No se pudo reanudar el pago con Stripe:", error);
    return jsonError("No se pudo iniciar el pago. Inténtalo de nuevo en unos minutos.", 502);
  }
}
