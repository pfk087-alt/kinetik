import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { testPaymentsAllowed } from "@/lib/settings";
import { TestPaymentClient } from "@/components/test-payment-client";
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

export default async function TestPaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { orderNumber } = await params;
  const { token } = await searchParams;

  if (!testPaymentsAllowed()) {
    return (
      <div className="container-x py-20 text-center">
        <h1 className="display text-3xl text-white">Pagos de prueba desactivados</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-zinc-500">
          Este entorno tiene una pasarela de pago real configurada. Vuelve al checkout para continuar con Stripe.
        </p>
        <Link href="/checkout" className="btn-primary mt-6">Ir al checkout</Link>
      </div>
    );
  }

  const order = await prisma.order.findUnique({ where: { orderNumber }, include: { items: true } });
  if (!order || !token || token !== order.accessToken) {
    return (
      <div className="container-x py-20 text-center">
        <h1 className="display text-3xl text-white">Pedido no encontrado</h1>
        <p className="mt-3 text-sm text-zinc-500">El enlace de pago no es válido o ha caducado.</p>
        <Link href="/cart" className="btn-secondary mt-6">Volver al carrito</Link>
      </div>
    );
  }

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
      <div className="mb-8">
        <div className="eyebrow">Modo de pruebas</div>
        <h1 className="display mt-2 text-4xl text-white md:text-5xl">Confirmar pedido</h1>
      </div>
      <TestPaymentClient
        orderNumber={order.orderNumber}
        token={token}
        email={order.email}
        totalCents={order.totalCents}
        currency={order.currency}
        items={items}
      />
    </div>
  );
}
