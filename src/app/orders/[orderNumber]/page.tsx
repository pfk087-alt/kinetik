import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, CreditCard, MapPin, Package, Truck } from "lucide-react";
import { getSessionWithUser } from "@/lib/auth";
import { getAccessibleOrder } from "@/lib/orders";
import { formatMoney } from "@/lib/pricing";
import { formatDateTime } from "@/lib/utils";
import { STATUS_LABELS, STATUS_STYLES, type CategoryKey } from "@/lib/constants";
import { DesignPreview } from "@/components/design-preview";
import { PayOrderButton } from "@/components/pay-order-button";
import type { DesignDocument } from "@/lib/design";

export const dynamic = "force-dynamic";

function parse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { orderNumber } = await params;
  const { token } = await searchParams;
  const session = await getSessionWithUser();
  const order = await getAccessibleOrder(orderNumber, token ?? null, session);
  if (!order) notFound();

  const address = parse<{
    firstName?: string;
    lastName?: string;
    line1?: string;
    line2?: string;
    city?: string;
    postalCode?: string;
    country?: string;
    phone?: string;
  }>(order.shippingAddress, {});
  const fulfillment = order.fulfillments[0];
  const tokenSuffix = token ? `?token=${encodeURIComponent(token)}` : "";
  const canPay = order.paymentStatus !== "PAID" && !["CANCELLED", "REFUNDED"].includes(order.status);

  return (
    <div className="container-x py-10 md:py-14">
      <Link href="/account" className="inline-flex items-center gap-2 text-xs text-zinc-400 transition hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Mi cuenta
      </Link>

      <div className="mt-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="eyebrow">Detalle del pedido</div>
          <h1 className="display mt-2 text-4xl text-white md:text-5xl">{order.orderNumber}</h1>
          <p className="mt-2 text-xs text-zinc-500">Realizado el {formatDateTime(order.createdAt)} · {order.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`badge ${STATUS_STYLES[order.status] ?? "border-white/10 bg-white/5 text-zinc-300"}`}>{STATUS_LABELS[order.status] ?? order.status}</span>
          <span className="badge border-white/10 bg-white/5 text-zinc-400">{order.paymentProvider === "stripe" ? "Stripe" : "Pago test"}</span>
        </div>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-5">
          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Estado del pedido</h2>
            <ol className="mt-5 space-y-0">
              {order.events.map((event, index) => (
                <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {index < order.events.length - 1 && <span className="absolute left-[9px] top-5 h-full w-px bg-white/10" />}
                  <span className={`mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full ${index === order.events.length - 1 ? "bg-volt text-ink-950" : "bg-white/10 text-zinc-400"}`}>
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <div>
                    <p className="text-[11px] leading-5 text-zinc-300">{event.message}</p>
                    <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-zinc-600">{formatDateTime(event.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
            {fulfillment?.trackingNumber && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-volt/20 bg-volt/[0.04] p-4">
                <div className="flex items-center gap-3">
                  <Truck className="h-5 w-5 text-volt" />
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Seguimiento{fulfillment.carrier ? ` · ${fulfillment.carrier}` : ""}</div>
                    <div className="text-sm font-semibold text-white">{fulfillment.trackingNumber}</div>
                  </div>
                </div>
                {fulfillment.trackingUrl && <a href={fulfillment.trackingUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">Abrir seguimiento</a>}
              </div>
            )}
            {fulfillment?.mode === "test" && (
              <p className="mt-3 text-[10px] text-amber-300/70">Esta orden de producción se creó en modo de pruebas (no se envió a Printful).</p>
            )}
          </section>

          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Artículos</h2>
            <div className="mt-4 space-y-4">
              {order.items.map((item) => {
                const snapshot = parse<{ design?: DesignDocument | null }>(item.snapshot, {});
                const printFiles = parse<Record<string, string>>(item.printFiles, {});
                return (
                  <div key={item.id} className="flex gap-4 border-b border-white/[0.05] pb-4 last:border-0 last:pb-0">
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-ink-800 to-ink-900">
                      <DesignPreview
                        category={item.category as CategoryKey}
                        colorHex={item.colorHex}
                        design={snapshot.design ?? null}
                        printFiles={printFiles}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-semibold text-white">{item.name}</h3>
                          <div className="text-right text-sm font-semibold text-white">{formatMoney(item.lineTotalCents, item.currency)}</div>
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-500">
                          {item.color} · Talla {item.size} · {item.model} {item.personalizationCents > 0 && <span className="text-volt">· Personalizada</span>}
                        </p>
                      </div>
                      <div className="text-[10px] text-zinc-600">Cantidad: {item.quantity} × {formatMoney(item.unitPriceCents, item.currency)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Resumen</h2>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-400"><dt>Subtotal</dt><dd>{formatMoney(order.subtotalCents, order.currency)}</dd></div>
              {order.discountCents > 0 && <div className="flex justify-between text-volt"><dt>Descuento</dt><dd>−{formatMoney(order.discountCents, order.currency)}</dd></div>}
              <div className="flex justify-between text-zinc-400"><dt>Envío</dt><dd>{order.shippingCents === 0 ? "Gratis" : formatMoney(order.shippingCents, order.currency)}</dd></div>
              <div className="flex justify-between text-zinc-400"><dt>IVA</dt><dd>{formatMoney(order.taxCents, order.currency)}</dd></div>
              <div className="flex justify-between border-t border-white/[0.08] pt-3 text-sm font-semibold text-white"><dt>Total</dt><dd>{formatMoney(order.totalCents, order.currency)}</dd></div>
            </dl>
            <p className="mt-3 flex items-center gap-2 text-[10px] text-zinc-500">
              <CreditCard className="h-3 w-3 text-volt" /> {order.paymentStatus === "PAID" ? "Pagado" : STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
              {order.paidAt ? ` · ${formatDateTime(order.paidAt)}` : ""}
            </p>
            {canPay && (
              <div className="mt-4">
                <PayOrderButton orderNumber={order.orderNumber} token={token ?? null} />
                <p className="mt-2 text-[10px] leading-4 text-zinc-600">
                  El pedido está reservado. Puedes completar el pago sin crear uno nuevo.
                </p>
              </div>
            )}
          </section>

          <section className="panel">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><MapPin className="h-4 w-4 text-volt" /> Envío</h2>
            <address className="mt-3 text-xs not-italic leading-6 text-zinc-400">
              {address.firstName} {address.lastName}<br />
              {address.line1}{address.line2 ? <><br />{address.line2}</> : null}<br />
              {address.postalCode} {address.city}<br />
              {address.country}
              {address.phone ? <><br />{address.phone}</> : null}
            </address>
          </section>

          {order.notes && (
            <section className="panel">
              <h2 className="font-display text-sm font-semibold text-white">Notas</h2>
              <p className="mt-2 whitespace-pre-line text-xs leading-5 text-zinc-400">{order.notes}</p>
            </section>
          )}

          <Link href={`/orders/${order.orderNumber}${tokenSuffix}`} className="btn-secondary w-full">
            <Package className="h-4 w-4" /> Actualizar estado
          </Link>
        </aside>
      </div>
    </div>
  );
}
