import type { NextRequest } from "next/server";
import { createOrderFromCheckout, type CreatedOrder } from "@/lib/orders";
import { checkoutSchema, zodMessage } from "@/lib/validation";
import { getSessionWithUser } from "@/lib/auth";
import { jsonError, jsonOk, getClientIp, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { stripeConfigured, testPaymentsAllowed } from "@/lib/settings";
import { createStripeCheckoutSession } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const limit = rateLimit(`checkout:${getClientIp(request)}`, 10, 60_000);
  if (!limit.ok) return jsonError("Demasiados intentos de compra. Espera un minuto.", 429);

  const body = await readJson(request);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return jsonError(zodMessage(parsed.error), 422);

  const session = await getSessionWithUser();

  let created: CreatedOrder;
  try {
    created = await createOrderFromCheckout(parsed.data, session);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "No se pudo crear el pedido.", 422);
  }

  if (stripeConfigured()) {
    try {
      const checkout = await createStripeCheckoutSession(created.order);
      await prisma.order.update({
        where: { id: created.order.id },
        data: { stripeSessionId: checkout.sessionId, paymentProvider: "stripe" },
      });
      return jsonOk({
        orderNumber: created.order.orderNumber,
        paymentUrl: checkout.url,
        provider: "stripe",
        testMode: false,
      });
    } catch (error) {
      console.error("Stripe checkout error:", error);
      if (testPaymentsAllowed()) {
        return jsonOk({
          orderNumber: created.order.orderNumber,
          paymentUrl: `/checkout/pay/${created.order.orderNumber}?token=${created.accessToken}`,
          provider: "test",
          testMode: true,
          warning:
            "No se pudo iniciar Stripe. El pedido se ha creado en modo de pruebas interno. Revisa la configuración de Stripe.",
        });
      }
      return jsonError(
        "El pago no está disponible en este momento. El pedido se ha guardado como pendiente; contacta con soporte indicando su número.",
        502,
        { orderNumber: created.order.orderNumber },
      );
    }
  }

  if (testPaymentsAllowed()) {
    return jsonOk({
      orderNumber: created.order.orderNumber,
      paymentUrl: `/checkout/pay/${created.order.orderNumber}?token=${created.accessToken}`,
      provider: "test",
      testMode: true,
    });
  }

  return jsonError(
    "No hay pasarela de pago configurada. Define STRIPE_SECRET_KEY para aceptar pagos reales.",
    503,
    { orderNumber: created.order.orderNumber },
  );
}
