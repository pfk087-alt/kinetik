import type { NextRequest } from "next/server";
import { getAccessibleOrder } from "@/lib/orders";
import { getSessionWithUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const session = await getSessionWithUser();
  const order = await getAccessibleOrder(orderNumber, token, session);
  if (!order) return jsonError("Pedido no encontrado o sin acceso.", 404);

  const safe = {
    orderNumber: order.orderNumber,
    email: order.email,
    customerName: order.customerName,
    status: order.status,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    subtotalCents: order.subtotalCents,
    discountCents: order.discountCents,
    shippingCents: order.shippingCents,
    taxCents: order.taxCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt,
    paidAt: order.paidAt,
    shippingAddress: safeParse(order.shippingAddress),
    items: order.items.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      size: item.size,
      color: item.color,
      colorHex: item.colorHex,
      model: item.model,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
      snapshot: safeParse(item.snapshot),
      printFiles: safeParse(item.printFiles),
    })),
    events: order.events.map((event) => ({ id: event.id, status: event.status, message: event.message, createdAt: event.createdAt })),
    fulfillments: order.fulfillments.map((f) => ({
      id: f.id,
      status: f.status,
      mode: f.mode,
      carrier: f.carrier,
      trackingNumber: f.trackingNumber,
      trackingUrl: f.trackingUrl,
      updatedAt: f.updatedAt,
    })),
  };

  return jsonOk({ order: safe });
}

function safeParse(value: string): Record<string, unknown> {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}
