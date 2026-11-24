import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { markOrderPaid } from "@/lib/orders";
import { jsonError, jsonOk, getClientIp, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { testPaymentsAllowed } from "@/lib/settings";

export const runtime = "nodejs";

/**
 * Pago simulado — SOLO disponible cuando no hay Stripe configurado y
 * ALLOW_TEST_PAYMENTS no es "false". Queda registrado como MODO PRUEBA.
 * No se procesa ningún dato de tarjeta ni se realiza ningún cargo.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const limit = rateLimit(`pay-test:${getClientIp(request)}`, 15, 60_000);
  if (!limit.ok) return jsonError("Demasiados intentos. Espera un momento.", 429);

  if (!testPaymentsAllowed()) {
    return jsonError("El modo de pago de prueba está desactivado. Configura Stripe para aceptar pagos.", 403);
  }

  const body = (await readJson(request)) as { token?: string } | null;
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order) return jsonError("Pedido no encontrado.", 404);
  if (!body?.token || body.token !== order.accessToken) {
    return jsonError("Token de pedido no válido.", 403);
  }
  if (order.status === "CANCELLED") return jsonError("Este pedido está cancelado.", 409);

  const result = await markOrderPaid(order.id, { paymentProvider: "test", sessionId: null });
  return jsonOk({
    orderNumber,
    status: result.order?.status ?? "PAID",
    paymentStatus: result.order?.paymentStatus ?? "PAID",
    testMode: true,
    message: result.alreadyPaid
      ? "El pedido ya estaba pagado."
      : "Pago de prueba confirmado. No se ha realizado ningún cargo real.",
  });
}
