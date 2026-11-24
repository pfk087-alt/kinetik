import { createHash, createHmac, randomUUID, timingSafeEqual } from "crypto";
import { Prisma, type Order, type OrderItem } from "@prisma/client";
import { prisma } from "./prisma";
import { getFulfillmentSettings, printfulConfigured } from "./settings";
import { sendShippingNotification } from "./email";

const PRINTFUL_BASE = "https://api.printful.com";
const placementMap: Record<string, string> = {
  front: "front",
  back: "back",
  leftSleeve: "left_sleeve",
  rightSleeve: "right_sleeve",
};

type OrderWithItems = Order & { items: OrderItem[] };

function printfulHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${process.env.PRINTFUL_API_KEY}`,
    "Content-Type": "application/json",
  };
  if (process.env.PRINTFUL_STORE_ID) headers["X-PF-Store-Id"] = process.env.PRINTFUL_STORE_ID;
  return headers;
}

export function resolveProviderVariantId(productVariantsJson: string, item: { size: string; color: string; model: string }): string | null {
  try {
    const map = JSON.parse(productVariantsJson || "{}") as Record<string, string>;
    const candidates = [
      `${item.model}|${item.size}|${item.color}`,
      `${item.color}|${item.size}`,
      `${item.size}|${item.color}`,
      `${item.size}|${item.model}`,
      item.size,
      `${item.color}|${item.size}|${item.model}`,
    ];
    for (const key of candidates) {
      if (map[key]) return String(map[key]);
    }
    const values = Object.values(map).filter(Boolean);
    return values.length === 1 ? String(values[0]) : null;
  } catch {
    return null;
  }
}

function absolutePrintUrl(url: string | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${appUrl}${url.startsWith("/") ? "" : "/"}${url}`;
}

export async function ensureFulfillment(orderId: string): Promise<{ created: boolean; testMode: boolean; message: string }> {
  const existing = await prisma.fulfillment.findFirst({ where: { orderId } });
  if (existing) return { created: false, testMode: existing.mode === "test", message: "La orden de producción ya existe." };

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) throw new Error("Pedido no encontrado.");
  if (order.paymentStatus !== "PAID") throw new Error("El pedido todavía no está pagado.");

  const settings = await getFulfillmentSettings();
  if (!settings.autoFulfill) return { created: false, testMode: true, message: "La creación automática está desactivada." };

  if (!printfulConfigured() || settings.testMode) {
    const externalId = `TEST-${order.orderNumber}-${randomUUID().slice(0, 8)}`;
    await prisma.$transaction([
      prisma.fulfillment.create({
        data: {
          orderId,
          provider: "printful",
          externalId,
          status: "IN_PROGRESS",
          mode: "test",
          raw: JSON.stringify({ simulated: true, note: "Modo de pruebas: no se ha contactado con Printful." }),
        },
      }),
      prisma.order.update({ where: { id: orderId }, data: { status: "IN_PRODUCTION" } }),
      prisma.orderEvent.create({
        data: {
          orderId,
          status: "IN_PRODUCTION",
          message: `Orden de producción creada en MODO PRUEBA (${externalId}). Configura PRINTFUL_API_KEY y desactiva el modo de pruebas para enviarla a Printful.`,
        },
      }),
    ]);
    return { created: true, testMode: true, message: "Orden de producción creada en modo de pruebas." };
  }

  const items: Array<Record<string, unknown>> = [];
  const missingVariants: string[] = [];
  for (const item of order.items) {
    const product = item.productId
      ? await prisma.product.findUnique({ where: { id: item.productId } })
      : null;
    const variantId = product ? resolveProviderVariantId(product.providerVariants, item) : null;
    if (!variantId) {
      missingVariants.push(`${item.name} · ${item.size} · ${item.color}`);
      continue;
    }
    let files: Array<{ type: string; url: string }> = [];
    try {
      const printFiles = JSON.parse(item.printFiles || "{}") as Record<string, string>;
      files = Object.entries(printFiles)
        .filter(([key, value]) => Boolean(value) && Boolean(placementMap[key]))
        .map(([key, value]) => ({ type: placementMap[key], url: absolutePrintUrl(value) as string }))
        .filter((file) => file.url);
    } catch {
      files = [];
    }
    items.push({
      sync_variant_id: Number.isFinite(Number(variantId)) ? Number(variantId) : variantId,
      quantity: item.quantity,
      files,
    });
  }

  if (missingVariants.length || items.length === 0) {
    const message = `No se puede enviar a Printful: faltan IDs de variante de proveedor para ${missingVariants.join(", ") || "los artículos"}. Configura providerVariants en el producto.`;
    await prisma.$transaction([
      prisma.fulfillment.create({
        data: {
          orderId,
          provider: "printful",
          externalId: `BLOCKED-${order.orderNumber}-${randomUUID().slice(0, 8)}`,
          status: "FAILED",
          mode: "live",
          raw: JSON.stringify({ error: message }),
        },
      }),
      prisma.orderEvent.create({
        data: { orderId, status: "PAID", message },
      }),
    ]);
    return { created: false, testMode: false, message };
  }

  const address = safeShippingAddress(order.shippingAddress);
  const payload = {
    external_id: order.orderNumber,
    recipient: {
      name: `${address.firstName} ${address.lastName}`.trim() || order.customerName,
      company: "",
      address1: address.line1,
      address2: address.line2 || "",
      city: address.city,
      state_code: address.state || "",
      country_code: address.country,
      zip: address.postalCode,
      phone: order.phone || address.phone || "",
      email: order.email,
    },
    items,
  };

  try {
    // `confirm=true` salta el estado borrador: la orden se envía a producción
    // automáticamente. `update_existing=true` permite reintentar sin duplicar
    // si el pedido ya existe en Printful con el mismo external_id.
    const response = await fetch(`${PRINTFUL_BASE}/orders?confirm=true&update_existing=true`, {
      method: "POST",
      headers: printfulHeaders(),
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25_000),
    });
    const data = (await response.json().catch(() => ({}))) as {
      code?: number;
      result?: { id?: number; status?: string };
      error?: { message?: string };
    };
    if (!response.ok) {
      throw new Error(data.error?.message || `Printful respondió ${response.status}`);
    }
    const externalId = String(data.result?.id ?? order.orderNumber);
    await prisma.$transaction([
      prisma.fulfillment.create({
        data: {
          orderId,
          provider: "printful",
          externalId,
          status: mapPrintfulOrderStatus(data.result?.status),
          mode: "live",
          raw: JSON.stringify(data),
        },
      }),
      prisma.order.update({ where: { id: orderId }, data: { status: "IN_PRODUCTION" } }),
      prisma.orderEvent.create({
        data: { orderId, status: "IN_PRODUCTION", message: `Orden ${externalId} creada en Printful.` },
      }),
    ]);
    return { created: true, testMode: false, message: `Orden ${externalId} creada en Printful.` };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido al contactar con Printful.";
    await prisma.$transaction([
      prisma.fulfillment.create({
        data: {
          orderId,
          provider: "printful",
          externalId: `ERROR-${order.orderNumber}-${randomUUID().slice(0, 8)}`,
          status: "FAILED",
          mode: "live",
          raw: JSON.stringify({ error: message }),
        },
      }),
      prisma.orderEvent.create({ data: { orderId, status: "PAID", message: `Error Printful: ${message}` } }),
    ]);
    return { created: false, testMode: false, message };
  }
}

function mapPrintfulOrderStatus(status?: string): string {
  switch ((status || "").toLowerCase()) {
    case "fulfilled":
    case "shipped":
      return "SHIPPED";
    case "delivered":
      return "DELIVERED";
    case "canceled":
    case "cancelled":
      return "CANCELLED";
    case "failed":
      return "FAILED";
    case "inprocess":
    case "in_progress":
    case "pending":
    case "onhold":
    case "on_hold":
    default:
      return "IN_PROGRESS";
  }
}

function safeShippingAddress(value: string): {
  firstName: string;
  lastName: string;
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
  phone?: string;
} {
  try {
    return JSON.parse(value);
  } catch {
    return { firstName: "", lastName: "", line1: "", city: "", postalCode: "", country: "ES" };
  }
}

export function verifyPrintfulSignature(
  rawBody: string,
  signature: string | null,
  querySecret: string | null = null,
): boolean {
  const secret = process.env.PRINTFUL_WEBHOOK_SECRET;
  if (!secret) return true;

  const matches = (value: string, expected: string): boolean => {
    const a = Buffer.from(value);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  };

  // La API v1 de Printful no firma el cuerpo del webhook; permite proteger la
  // URL con un secreto compartido (?secret=...). También aceptamos HMAC-SHA256
  // (hex o base64) para integraciones/proxies que sí firmen la petición.
  if (querySecret && matches(querySecret.trim(), secret)) return true;
  if (!signature) return false;

  const expectedHex = createHmac("sha256", secret).update(rawBody).digest("hex");
  const expectedB64 = createHmac("sha256", secret).update(rawBody).digest("base64");
  const normalized = signature.trim();
  try {
    return matches(normalized.toLowerCase(), expectedHex) || matches(normalized, expectedB64);
  } catch {
    return false;
  }
}

interface PrintfulWebhookPayload {
  type?: string;
  created?: number;
  eventId?: string;
  data?: {
    order?: {
      id?: number | string;
      external_id?: string;
      status?: string;
    };
    shipment?: {
      id?: number | string;
      tracking_number?: string;
      tracking_url?: string;
      carrier?: string;
      service?: string;
    };
    tracking_number?: string;
    tracking_url?: string;
    carrier?: string;
  };
}

export async function processPrintfulWebhook(
  rawBody: string,
  payload: PrintfulWebhookPayload,
): Promise<{ ok: boolean; duplicate: boolean; message: string }> {
  const orderData = payload.data?.order;
  const shipment = payload.data?.shipment;
  const externalId = orderData?.external_id ? String(orderData.external_id) : "";
  const providerOrderId = orderData?.id ? String(orderData.id) : "";
  const eventType = payload.type || "unknown";
  const eventId =
    payload.eventId ||
    createHash("sha256")
      .update(`${eventType}|${providerOrderId}|${externalId}|${payload.created ?? ""}|${shipment?.id ?? ""}|${shipment?.tracking_number ?? ""}|${rawBody}`)
      .digest("hex");

  try {
    await prisma.webhookEvent.create({
      data: { provider: "printful", eventId, eventType, payload: rawBody.slice(0, 90_000) },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: true, duplicate: true, message: "Evento ya procesado (idempotencia)." };
    }
    throw error;
  }

  try {
    return await applyPrintfulWebhook(payload);
  } catch (error) {
    // Un fallo de procesamiento no debe bloquear los reintentos de Printful.
    await prisma.webhookEvent
      .deleteMany({ where: { provider: "printful", eventId } })
      .catch(() => undefined);
    throw error;
  }
}

async function applyPrintfulWebhook(
  payload: PrintfulWebhookPayload,
): Promise<{ ok: boolean; duplicate: boolean; message: string }> {
  const orderData = payload.data?.order;
  const shipment = payload.data?.shipment;
  const externalId = orderData?.external_id ? String(orderData.external_id) : "";
  const providerOrderId = orderData?.id ? String(orderData.id) : "";
  const eventType = payload.type || "unknown";

  let fulfillment = providerOrderId
    ? await prisma.fulfillment.findUnique({ where: { externalId: providerOrderId } })
    : null;
  if (!fulfillment && externalId) {
    fulfillment = await prisma.fulfillment.findUnique({ where: { externalId } });
  }
  let order: OrderWithItems | null = null;
  if (fulfillment) {
    order = await prisma.order.findUnique({ where: { id: fulfillment.orderId }, include: { items: true } });
  } else if (externalId) {
    order = await prisma.order.findUnique({ where: { orderNumber: externalId }, include: { items: true } });
  }

  if (!order) {
    return { ok: true, duplicate: false, message: "Evento registrado, pero no hay pedido asociado." };
  }

  if (!fulfillment) {
    fulfillment = await prisma.fulfillment.create({
      data: {
        orderId: order.id,
        provider: "printful",
        externalId: providerOrderId || `PRINTFUL-${order.orderNumber}`,
        status: "IN_PROGRESS",
        mode: "live",
        raw: JSON.stringify(payload),
      },
    });
  }

  const trackingNumber = shipment?.tracking_number || payload.data?.tracking_number;
  const trackingUrl = shipment?.tracking_url || payload.data?.tracking_url;
  const carrier = shipment?.carrier || payload.data?.carrier;

  if (eventType === "order_delivered" || orderData?.status === "delivered") {
    await prisma.$transaction([
      prisma.fulfillment.update({
        where: { id: fulfillment.id },
        data: {
          status: "DELIVERED",
          trackingNumber: trackingNumber || fulfillment.trackingNumber,
          trackingUrl: trackingUrl || fulfillment.trackingUrl,
          carrier: carrier || fulfillment.carrier,
          raw: JSON.stringify(payload),
        },
      }),
      prisma.order.update({ where: { id: order.id }, data: { status: "DELIVERED" } }),
      prisma.orderEvent.create({ data: { orderId: order.id, status: "DELIVERED", message: "Pedido entregado según el proveedor." } }),
    ]);
    return { ok: true, duplicate: false, message: "Pedido entregado." };
  }

  if (trackingNumber || eventType === "package_shipped" || eventType === "shipment_created") {
    const isNewShipment = order.status !== "SHIPPED" && order.status !== "DELIVERED";
    await prisma.$transaction([
      prisma.fulfillment.update({
        where: { id: fulfillment.id },
        data: {
          status: "SHIPPED",
          trackingNumber: trackingNumber || fulfillment.trackingNumber,
          trackingUrl: trackingUrl || fulfillment.trackingUrl,
          carrier: carrier || fulfillment.carrier,
          raw: JSON.stringify(payload),
        },
      }),
      prisma.order.update({ where: { id: order.id }, data: { status: "SHIPPED" } }),
      prisma.orderEvent.create({
        data: {
          orderId: order.id,
          status: "SHIPPED",
          message: trackingNumber
            ? `Envío creado. Seguimiento: ${trackingNumber}${carrier ? ` (${carrier})` : ""}`
            : "Envío creado por el proveedor.",
        },
      }),
    ]);
    if (isNewShipment) {
      await sendShippingNotification(order, { number: trackingNumber, url: trackingUrl, carrier }).catch(() => undefined);
    }
    return { ok: true, duplicate: false, message: "Envío actualizado." };
  }

  if (eventType === "order_failed") {
    await prisma.$transaction([
      prisma.fulfillment.update({ where: { id: fulfillment.id }, data: { status: "FAILED", raw: JSON.stringify(payload) } }),
      prisma.orderEvent.create({
        data: { orderId: order.id, status: order.status, message: "Printful informa de un fallo de producción. Revisa el pedido en el panel." },
      }),
    ]);
    return { ok: true, duplicate: false, message: "Fallo de producción registrado." };
  }

  if (eventType === "order_canceled" || orderData?.status === "canceled") {
    await prisma.$transaction([
      prisma.fulfillment.update({ where: { id: fulfillment.id }, data: { status: "CANCELLED", raw: JSON.stringify(payload) } }),
      prisma.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } }),
      prisma.orderEvent.create({ data: { orderId: order.id, status: "CANCELLED", message: "Pedido cancelado en Printful." } }),
    ]);
    return { ok: true, duplicate: false, message: "Pedido cancelado." };
  }

  const mapped = mapPrintfulOrderStatus(orderData?.status);
  if (mapped === "SHIPPED" && order.status !== "DELIVERED") {
    // Sin número de seguimiento todavía: mantener en fabricación hasta recibir package_shipped.
  }
  await prisma.$transaction([
    prisma.fulfillment.update({ where: { id: fulfillment.id }, data: { raw: JSON.stringify(payload), status: mapped } }),
    ...(order.status !== "SHIPPED" && order.status !== "DELIVERED"
      ? [prisma.order.update({ where: { id: order.id }, data: { status: "IN_PRODUCTION" } })]
      : []),
    prisma.orderEvent.create({
      data: { orderId: order.id, status: "IN_PRODUCTION", message: `Actualización del proveedor: ${eventType}.` },
    }),
  ]);
  return { ok: true, duplicate: false, message: "Estado actualizado." };
}

export async function advanceTestFulfillment(orderId: string): Promise<{ message: string }> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) throw new Error("Pedido no encontrado.");
  if (order.paymentStatus !== "PAID") throw new Error("El pedido debe estar pagado.");
  const fulfillment = await prisma.fulfillment.findFirst({ where: { orderId } });
  if (!fulfillment) throw new Error("No existe orden de producción. Créala primero.");

  if (fulfillment.status === "IN_PROGRESS" || fulfillment.status === "PENDING") {
    const trackingNumber = `KNT-${order.orderNumber.replace(/[^0-9A-Z]/g, "").slice(-8)}`;
    await prisma.$transaction([
      prisma.fulfillment.update({
        where: { id: fulfillment.id },
        data: {
          status: "SHIPPED",
          trackingNumber,
          trackingUrl: `${(process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "")}/orders/${order.orderNumber}?token=${order.accessToken}`,
          carrier: "KINETIK TEST LOGISTICS",
        },
      }),
      prisma.order.update({ where: { id: order.id }, data: { status: "SHIPPED" } }),
      prisma.orderEvent.create({
        data: { orderId: order.id, status: "SHIPPED", message: `[MODO PRUEBA] Envío simulado con seguimiento ${trackingNumber}.` },
      }),
    ]);
    await sendShippingNotification(order, {
      number: trackingNumber,
      carrier: "KINETIK TEST LOGISTICS",
      url: `${(process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "")}/orders/${order.orderNumber}?token=${order.accessToken}`,
    }).catch(() => undefined);
    return { message: "Envío simulado creado (modo prueba)." };
  }

  if (fulfillment.status === "SHIPPED") {
    await prisma.$transaction([
      prisma.fulfillment.update({ where: { id: fulfillment.id }, data: { status: "DELIVERED" } }),
      prisma.order.update({ where: { id: order.id }, data: { status: "DELIVERED" } }),
      prisma.orderEvent.create({
        data: { orderId: order.id, status: "DELIVERED", message: "[MODO PRUEBA] Pedido marcado como entregado." },
      }),
    ]);
    return { message: "Pedido marcado como entregado (modo prueba)." };
  }

  throw new Error("La orden de producción ya está en su estado final.");
}

export async function retryFulfillment(orderId: string): Promise<{ message: string }> {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("Pedido no encontrado.");
  if (order.paymentStatus !== "PAID") throw new Error("El pedido debe estar pagado para crear la orden de producción.");

  const existing = await prisma.fulfillment.findFirst({ where: { orderId }, orderBy: { createdAt: "desc" } });
  if (!existing) {
    const result = await ensureFulfillment(orderId);
    return { message: result.message };
  }
  if (!["FAILED", "CANCELLED"].includes(existing.status)) {
    throw new Error("Solo se pueden reintentar órdenes de producción fallidas o canceladas.");
  }

  await prisma.fulfillment.delete({ where: { id: existing.id } });
  const result = await ensureFulfillment(orderId);
  return { message: result.message };
}

export async function syncFulfillmentFromProvider(orderId: string): Promise<{ message: string }> {
  const fulfillment = await prisma.fulfillment.findFirst({ where: { orderId }, orderBy: { createdAt: "desc" } });
  if (!fulfillment) throw new Error("No existe orden de producción.");
  if (fulfillment.mode === "test") throw new Error("Esta orden está en modo de pruebas. Usa «Avanzar estado».");
  if (!printfulConfigured()) throw new Error("PRINTFUL_API_KEY no está configurada.");
  if (fulfillment.externalId.startsWith("ERROR-") || fulfillment.externalId.startsWith("BLOCKED-")) {
    throw new Error("La orden no llegó a crearse en Printful. Usa «Reintentar producción».");
  }

  const response = await fetch(`${PRINTFUL_BASE}/orders/${encodeURIComponent(fulfillment.externalId)}`, {
    headers: printfulHeaders(),
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await response.json().catch(() => ({}))) as {
    result?: {
      status?: string;
      shipments?: Array<{ tracking_number?: string; tracking_url?: string; carrier?: string }>;
    };
    error?: { message?: string };
  };
  if (!response.ok) throw new Error(data.error?.message || `Printful respondió ${response.status}`);
  const shipment = data.result?.shipments?.find((item) => item.tracking_number) ?? data.result?.shipments?.[0];
  const mapped = mapPrintfulOrderStatus(data.result?.status);
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("Pedido no encontrado.");

  const fulfillmentStatus = shipment ? "SHIPPED" : mapped;
  const orderStatus =
    fulfillmentStatus === "SHIPPED"
      ? order.status === "DELIVERED"
        ? "DELIVERED"
        : "SHIPPED"
      : fulfillmentStatus === "DELIVERED"
        ? "DELIVERED"
        : fulfillmentStatus === "CANCELLED"
          ? "CANCELLED"
          : ["PENDING", "PAID"].includes(order.status)
            ? "IN_PRODUCTION"
            : order.status;

  await prisma.$transaction([
    prisma.fulfillment.update({
      where: { id: fulfillment.id },
      data: {
        status: fulfillmentStatus,
        trackingNumber: shipment?.tracking_number || fulfillment.trackingNumber,
        trackingUrl: shipment?.tracking_url || fulfillment.trackingUrl,
        carrier: shipment?.carrier || fulfillment.carrier,
        raw: JSON.stringify(data),
      },
    }),
    prisma.order.update({ where: { id: orderId }, data: { status: orderStatus } }),
    prisma.orderEvent.create({
      data: {
        orderId,
        status: orderStatus,
        message: shipment?.tracking_number
          ? `Estado sincronizado desde Printful. Seguimiento: ${shipment.tracking_number}`
          : `Estado sincronizado desde Printful: ${data.result?.status ?? "sin cambios"}.`,
      },
    }),
  ]);
  return { message: "Estado sincronizado desde Printful." };
}
