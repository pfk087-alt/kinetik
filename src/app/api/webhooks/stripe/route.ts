import type { NextRequest } from "next/server";
import Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { markOrderPaid } from "@/lib/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripe = getStripe();
  if (!stripe || !secret) {
    return Response.json({ error: "Stripe webhook no configurado." }, { status: 503 });
  }
  if (!signature) return Response.json({ error: "Falta la firma de Stripe." }, { status: 400 });

  const rawBody = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch (error) {
    console.error("Firma Stripe inválida:", error instanceof Error ? error.message : error);
    return Response.json({ error: "Firma inválida." }, { status: 400 });
  }

  try {
    await prisma.webhookEvent.create({
      data: { provider: "stripe", eventId: event.id, eventType: event.type, payload: rawBody.slice(0, 90_000) },
    });
  } catch (error) {
    // Solo un evento ya registrado es un duplicado. Un fallo real de base de
    // datos debe devolver 500 para que Stripe reintente.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ received: true, duplicate: true });
    }
    console.error("No se pudo registrar el webhook de Stripe:", error);
    return Response.json({ error: "No se pudo registrar el evento." }, { status: 500 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId;
        if (orderId && session.payment_status === "paid") {
          await markOrderPaid(orderId, {
            paymentIntentId:
              typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
            paymentProvider: "stripe",
            sessionId: session.id,
          });
        }
        break;
      }
      case "payment_intent.succeeded": {
        const intent = event.data.object as Stripe.PaymentIntent;
        const orderId = intent.metadata?.orderId;
        if (orderId) {
          await markOrderPaid(orderId, { paymentIntentId: intent.id, paymentProvider: "stripe" });
        }
        break;
      }
      case "checkout.session.async_payment_failed":
      case "payment_intent.payment_failed": {
        const object = event.data.object as { metadata?: Record<string, string> };
        const orderId = object.metadata?.orderId;
        if (orderId) {
          await prisma.order.updateMany({
            where: { id: orderId, paymentStatus: { not: "PAID" } },
            data: { paymentStatus: "FAILED" },
          });
          await prisma.orderEvent.create({
            data: { orderId, status: "PENDING", message: "Stripe informó de un fallo en el pago. El pedido sigue pendiente." },
          });
        }
        break;
      }
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId;
        if (orderId) {
          await prisma.orderEvent.create({
            data: { orderId, status: "PENDING", message: "La sesión de pago expiró. El pedido permanece pendiente." },
          });
        }
        break;
      }
      default:
        break;
    }
    return Response.json({ received: true });
  } catch (error) {
    // Si el procesamiento falla, liberamos el evento para que el reintento de
    // Stripe no se descarte como duplicado y el pedido pueda confirmarse.
    await prisma.webhookEvent
      .deleteMany({ where: { provider: "stripe", eventId: event.id } })
      .catch(() => undefined);
    console.error("Error procesando webhook Stripe:", error);
    return Response.json({ error: "Error procesando el evento." }, { status: 500 });
  }
}
