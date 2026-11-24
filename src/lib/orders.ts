import { randomUUID } from "crypto";
import type { Order, OrderItem } from "@prisma/client";
import { prisma } from "./prisma";
import { calculateQuote, computeUnitPrice } from "./pricing";
import { getPricingConfig } from "./settings";
import { normalizeDesignDocument, countLayers, type DesignDocument } from "./design";
import { sendOrderConfirmation } from "./email";
import { ensureFulfillment } from "./fulfillment";
import type { SessionUser } from "./auth";

type CheckoutInput = {
  email: string;
  name: string;
  phone?: string;
  notes?: string;
  shipping: {
    firstName: string;
    lastName: string;
    line1: string;
    line2?: string;
    city: string;
    postalCode: string;
    country: string;
    state?: string;
    phone: string;
  };
  items: Array<{
    productId: string;
    quantity: number;
    size: string;
    color: string;
    colorHex: string;
    model: string;
    personalized: boolean;
    designId?: string;
    design?: unknown;
    printFiles?: Record<string, string>;
  }>;
};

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

async function generateOrderNumber(): Promise<string> {
  const now = new Date();
  const date = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  for (let i = 0; i < 12; i++) {
    const suffix = randomUUID().replace(/-/g, "").slice(0, 5).toUpperCase();
    const candidate = `KNT-${date}-${suffix}`;
    const existing = await prisma.order.findUnique({ where: { orderNumber: candidate }, select: { id: true } });
    if (!existing) return candidate;
  }
  return `KNT-${date}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

export interface CreatedOrder {
  order: Order & { items: OrderItem[] };
  accessToken: string;
}

export async function createOrderFromCheckout(input: CheckoutInput, session: SessionUser | null): Promise<CreatedOrder> {
  const productIds = Array.from(new Set(input.items.map((item) => item.productId)));
  const products = await prisma.product.findMany({ where: { id: { in: productIds }, active: true } });
  const productMap = new Map(products.map((product) => [product.id, product]));
  if (products.length !== productIds.length) {
    throw new Error("Uno de los productos ya no está disponible.");
  }

  const pricing = await getPricingConfig();
  const quoteInputs = input.items.map((item) => {
    const product = productMap.get(item.productId);
    if (!product) throw new Error("Producto no encontrado.");
    const sizes = parseStringArray(product.sizes);
    const colors = parseColors(product.colors);
    const models = parseStringArray(product.models);
    if (!sizes.includes(item.size)) throw new Error(`Talla no disponible para ${product.name}.`);
    if (!models.includes(item.model)) throw new Error(`Modelo no disponible para ${product.name}.`);
    const selectedColor = colors.find((c) => c.name === item.color);
    if (!selectedColor) throw new Error(`Color no disponible para ${product.name}.`);
    if (selectedColor.hex.toLowerCase() !== item.colorHex.toLowerCase()) {
      throw new Error(`El color seleccionado no coincide con el color de ${product.name}.`);
    }
    if (item.personalized && !product.customizable) throw new Error(`${product.name} no admite personalización.`);
    if (item.personalized && !item.design) throw new Error("Falta el diseño de una de las prendas personalizadas.");
    if (item.design) {
      const doc = normalizeDesignDocument(item.design);
      if (!doc || doc.productId !== product.id) throw new Error("El diseño no corresponde al producto seleccionado.");
      if (item.personalized && countLayers(doc) === 0) throw new Error("El diseño está vacío.");
    }
    const unit = computeUnitPrice({ product, personalized: item.personalized, size: item.size, priceConfig: pricing });
    return {
      unitPriceCents: unit.basePriceCents,
      costCents: product.costCents,
      quantity: item.quantity,
      personalized: item.personalized,
      size: item.size,
    };
  });

  const quote = calculateQuote(quoteInputs, pricing);
  const orderNumber = await generateOrderNumber();
  const accessToken = randomUUID();

  const created = await prisma.$transaction(async (tx) => {
    const designIds: Array<string | null> = [];
    for (const item of input.items) {
      if (!item.design) {
        designIds.push(null);
        continue;
      }
      const product = productMap.get(item.productId)!;
      const doc = normalizeDesignDocument({
        ...(item.design as object),
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        category: product.category,
        size: item.size,
        model: item.model,
        garmentColor: item.colorHex,
        garmentColorName: item.color,
      }) as DesignDocument;
      const printFiles = sanitizePrintFiles(item.printFiles);
      const design = await tx.design.create({
        data: {
          name: `${product.name} · ${item.color} · ${item.size}`.slice(0, 80),
          userId: session?.id ?? null,
          productId: product.id,
          accessToken: randomUUID(),
          data: JSON.stringify(doc),
          printFiles: JSON.stringify(printFiles),
          status: "ORDERED",
        },
      });
      designIds.push(design.id);
    }

    const order = await tx.order.create({
      data: {
        orderNumber,
        accessToken,
        userId: session?.id ?? null,
        email: input.email,
        customerName: input.name,
        phone: input.phone || input.shipping.phone,
        status: "PENDING",
        paymentStatus: "UNPAID",
        currency: pricing.currency,
        subtotalCents: quote.subtotalCents,
        personalizationCents: quote.personalizationCents,
        discountCents: quote.discountCents,
        shippingCents: quote.shippingCents,
        taxCents: quote.taxCents,
        totalCents: quote.totalCents,
        costCents: quote.costCents,
        shippingAddress: JSON.stringify(input.shipping),
        billingAddress: JSON.stringify(input.shipping),
        notes: input.notes || null,
        items: {
          create: input.items.map((item, index) => {
            const product = productMap.get(item.productId)!;
            const line = quote.lines[index];
            const printFiles = sanitizePrintFiles(item.printFiles);
            return {
              productId: product.id,
              designId: designIds[index],
              name: product.name,
              category: product.category,
              size: item.size,
              color: item.color,
              colorHex: item.colorHex,
              model: item.model,
              quantity: line.quantity,
              unitPriceCents: line.effectiveUnitPriceCents,
              personalizationCents: line.personalizationCents,
              lineTotalCents: line.lineTotalCents,
              costCents: line.lineCostCents,
              currency: pricing.currency,
              providerVariantId: null,
              snapshot: JSON.stringify({
                design: item.design ?? null,
                productSlug: product.slug,
                productName: product.name,
                category: product.category,
                color: item.color,
                colorHex: item.colorHex,
                size: item.size,
                model: item.model,
                personalized: item.personalized,
              }),
              printFiles: JSON.stringify(printFiles),
            };
          }),
        },
        events: {
          create: { status: "PENDING", message: "Pedido creado. Pendiente de pago." },
        },
      },
      include: { items: true },
    });
    return order;
  });

  return { order: created, accessToken };
}

export function parseColors(value: string): Array<{ name: string; hex: string }> {
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c) => c && typeof c.name === "string" && typeof c.hex === "string")
      .map((c) => ({ name: c.name, hex: c.hex }));
  } catch {
    return [];
  }
}

export function parseStringArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export async function markOrderPaid(
  orderId: string,
  options: { paymentIntentId?: string | null; paymentProvider?: string; sessionId?: string | null } = {},
): Promise<{ alreadyPaid: boolean; order: (Order & { items: OrderItem[] }) | null }> {
  const result = await prisma.order.updateMany({
    where: { id: orderId, paymentStatus: { not: "PAID" }, status: { not: "CANCELLED" } },
    data: {
      paymentStatus: "PAID",
      status: "PAID",
      paidAt: new Date(),
      paymentProvider: options.paymentProvider ?? "stripe",
      stripePaymentIntentId: options.paymentIntentId ?? undefined,
      stripeSessionId: options.sessionId ?? undefined,
    },
  });

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return { alreadyPaid: false, order: null };
  if (result.count === 0) return { alreadyPaid: order.paymentStatus === "PAID", order };

  await prisma.orderEvent.create({
    data: {
      orderId,
      status: "PAID",
      message:
        options.paymentProvider === "test"
          ? "Pago confirmado en MODO PRUEBA. No se ha realizado ningún cargo real."
          : "Pago confirmado por Stripe.",
    },
  });

  sendOrderConfirmation(order).catch((error) => console.error("Email de confirmación:", error));
  ensureFulfillment(order.id).catch((error) => console.error("Fulfillment:", error));

  return { alreadyPaid: false, order };
}

export async function getOrderByNumber(orderNumber: string) {
  return prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      events: { orderBy: { createdAt: "asc" } },
      fulfillments: { orderBy: { createdAt: "desc" } },
    },
  });
}

export function canAccessOrder(
  order: { accessToken: string; userId: string | null },
  token: string | null,
  session: SessionUser | null,
): boolean {
  if (session?.role === "ADMIN") return true;
  if (session && order.userId === session.id) return true;
  if (token && token === order.accessToken) return true;
  return false;
}

export async function getAccessibleOrder(orderNumber: string, token: string | null, session: SessionUser | null) {
  const order = await getOrderByNumber(orderNumber);
  if (!order) return null;
  if (!canAccessOrder(order, token, session)) return null;
  return order;
}

export async function getUserOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: { items: true, fulfillments: true },
    orderBy: { createdAt: "desc" },
  });
}

export function orderPreviewItems(order: { items: OrderItem[] }) {
  return order.items.map((item) => {
    let snapshot: Record<string, unknown> = {};
    try {
      snapshot = JSON.parse(item.snapshot);
    } catch {
      snapshot = {};
    }
    return { ...item, snapshot };
  });
}

export function profitForOrder(order: Pick<Order, "totalCents" | "taxCents" | "shippingCents" | "discountCents" | "costCents">): number {
  return order.totalCents - order.taxCents - order.shippingCents - order.costCents;
}

