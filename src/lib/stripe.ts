import Stripe from "stripe";
import type { Order, OrderItem } from "@prisma/client";
import { formatMoney } from "./pricing";

let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!client) {
    client = new Stripe(key, {
      appInfo: { name: "KINETIK", version: "1.0.0" },
      maxNetworkRetries: 2,
    });
  }
  return client;
}

const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

export async function createStripeCheckoutSession(
  order: Order & { items: OrderItem[] },
): Promise<{ url: string; sessionId: string }> {
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe no está configurado (STRIPE_SECRET_KEY).");

  const description = order.items
    .map((item) => {
      const personalization = item.personalizationCents > 0 ? " · personalizada" : "";
      return `${item.quantity}× ${item.name} (${item.size}, ${item.color})${personalization}`;
    })
    .join(" | ")
    .slice(0, 500);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    locale: "es",
    customer_email: order.email,
    client_reference_id: order.id,
    metadata: {
      orderId: order.id,
      orderNumber: order.orderNumber,
    },
    payment_intent_data: {
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
      },
      description: `KINETIK ${order.orderNumber}`,
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: order.currency.toLowerCase(),
          unit_amount: order.totalCents,
          product_data: {
            name: `Pedido KINETIK ${order.orderNumber}`,
            description,
          },
        },
      },
    ],
    success_url: `${appUrl()}/checkout/success?order=${order.orderNumber}&token=${order.accessToken}`,
    cancel_url: `${appUrl()}/checkout?cancelado=1`,
    allow_promotion_codes: false,
    billing_address_collection: "auto",
    shipping_address_collection: {
      allowed_countries: ["ES", "FR", "PT", "IT", "DE", "NL", "BE", "IE", "AT", "SE", "DK", "FI", "GB", "US", "CA", "MX", "AR", "CL", "CO", "AU", "JP"],
    },
  });

  if (!session.url) throw new Error("Stripe no devolvió una URL de pago.");
  return { url: session.url, sessionId: session.id };
}

export function stripeAmount(order: Order): string {
  return formatMoney(order.totalCents, order.currency);
}
