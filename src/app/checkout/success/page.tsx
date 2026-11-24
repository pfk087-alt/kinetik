import Link from "next/link";
import { getSessionWithUser } from "@/lib/auth";
import { getAccessibleOrder } from "@/lib/orders";
import { smtpConfigured } from "@/lib/settings";
import { SuccessClient } from "@/components/success-client";
import type { CategoryKey } from "@/lib/constants";
import type { DesignDocument } from "@/lib/design";

export const dynamic = "force-dynamic";

function parse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; token?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionWithUser();
  if (!params.order) {
    return <MissingOrder />;
  }
  const order = await getAccessibleOrder(params.order, params.token ?? null, session);
  if (!order) return <MissingOrder />;

  const items = order.items.map((item) => {
    const snapshot = parse<{ design?: DesignDocument | null }>(item.snapshot, {});
    return {
      id: item.id,
      name: item.name,
      size: item.size,
      color: item.color,
      colorHex: item.colorHex,
      quantity: item.quantity,
      lineTotalCents: item.lineTotalCents,
      category: item.category as CategoryKey,
      design: snapshot.design ?? null,
      printFiles: parse<Record<string, string>>(item.printFiles, {}),
    };
  });

  return (
    <div className="container-x py-10 md:py-14">
      <SuccessClient
        token={params.token ?? null}
        emailReady={smtpConfigured()}
        initialOrder={{
          orderNumber: order.orderNumber,
          email: order.email,
          paymentStatus: order.paymentStatus,
          status: order.status,
          currency: order.currency,
          totalCents: order.totalCents,
          createdAt: order.createdAt.toISOString(),
          items,
          events: order.events.map((event) => ({
            id: event.id,
            status: event.status,
            message: event.message,
            createdAt: event.createdAt.toISOString(),
          })),
          fulfillments: order.fulfillments.map((fulfillment) => ({
            id: fulfillment.id,
            status: fulfillment.status,
            mode: fulfillment.mode,
            carrier: fulfillment.carrier,
            trackingNumber: fulfillment.trackingNumber,
            trackingUrl: fulfillment.trackingUrl,
          })),
        }}
      />
    </div>
  );
}

function MissingOrder() {
  return (
    <div className="container-x py-20 text-center">
      <h1 className="display text-3xl text-white">Pedido no encontrado</h1>
      <p className="mx-auto mt-3 max-w-md text-sm text-zinc-500">
        El enlace no es válido o el pedido pertenece a otra cuenta. Accede con el email de compra o revisa tu cuenta.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/account" className="btn-primary">Mi cuenta</Link>
        <Link href="/shop" className="btn-secondary">Volver a la tienda</Link>
      </div>
    </div>
  );
}
