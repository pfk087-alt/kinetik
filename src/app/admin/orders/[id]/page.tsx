import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Download,
  FileText,
  Mail,
  MapPin,
  Palette,
  Printer,
  UserRound,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/pricing";
import { formatDateTime } from "@/lib/utils";
import { STATUS_LABELS, STATUS_STYLES, type CategoryKey } from "@/lib/constants";
import { adminParse } from "@/lib/admin";
import { DesignPreview } from "@/components/design-preview";
import { OrderAdminPanel } from "@/components/admin/order-admin-panel";
import type { DesignDocument } from "@/lib/design";

export const metadata: Metadata = { title: "Pedido · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      events: { orderBy: { createdAt: "asc" } },
      fulfillments: { orderBy: { createdAt: "desc" } },
      emails: { orderBy: { createdAt: "desc" } },
      user: { select: { id: true, name: true, email: true, createdAt: true } },
    },
  });
  if (!order) notFound();

  const address = adminParse<{
    firstName?: string; lastName?: string; line1?: string; line2?: string; city?: string; postalCode?: string; country?: string; state?: string; phone?: string;
  }>(order.shippingAddress, {});
  const fulfillment = order.fulfillments[0] ?? null;
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const profit = order.totalCents - order.taxCents - order.shippingCents - order.costCents;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Link href="/admin/orders" className="inline-flex items-center gap-2 text-xs text-zinc-400 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Todos los pedidos
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <h1 className="display text-3xl text-white md:text-4xl">{order.orderNumber}</h1>
            <span className={`badge ${STATUS_STYLES[order.status] ?? "border-white/10 bg-white/5 text-zinc-400"}`}>{STATUS_LABELS[order.status] ?? order.status}</span>
            <span className={`badge ${order.paymentStatus === "PAID" ? "border-volt/25 bg-volt/[0.07] text-volt" : "border-amber-400/25 bg-amber-400/[0.07] text-amber-300"}`}>
              {STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
            </span>
            {order.notes?.includes("[DEMO]") && <span className="badge border-white/10 bg-white/5 text-zinc-500">Demo</span>}
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            {formatDateTime(order.createdAt)} · {units} unidades · {order.paymentProvider === "stripe" ? "Stripe" : "Pago en modo prueba"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/orders/${order.orderNumber}?token=${order.accessToken}`} target="_blank" className="btn-secondary btn-sm">Vista del cliente</Link>
          <Link href={`/admin/orders/${order.id}/invoice`} className="btn-primary btn-sm"><Printer className="h-3.5 w-3.5" /> Factura</Link>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr] xl:items-start">
        <div className="space-y-5">
          <section className="panel">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-white">Artículos y archivos de producción</h2>
              <span className="text-[10px] text-zinc-500">{order.items.length} {order.items.length === 1 ? "línea" : "líneas"}</span>
            </div>
            <div className="mt-4 space-y-4">
              {order.items.map((item) => {
                const snapshot = adminParse<{ design?: DesignDocument | null; personalized?: boolean }>(item.snapshot, {});
                const printFiles = adminParse<Record<string, string>>(item.printFiles, {});
                return (
                  <div key={item.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <div className="flex gap-4">
                      <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-ink-800 to-ink-900">
                        <DesignPreview
                          category={item.category as CategoryKey}
                          colorHex={item.colorHex}
                          design={snapshot.design ?? null}
                          printFiles={printFiles}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-sm font-semibold text-white">{item.name}</h3>
                            <p className="mt-1 text-[11px] text-zinc-500">
                              {item.color} · Talla {item.size} · {item.model}
                              {item.personalizationCents > 0 && <span className="text-volt"> · Personalizada</span>}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold text-white">{formatMoney(item.lineTotalCents, item.currency)}</div>
                            <div className="text-[10px] text-zinc-600">{item.quantity} × {formatMoney(item.unitPriceCents, item.currency)}</div>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {Object.entries(printFiles).map(([view, url]) => (
                            <a key={view} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[9px] text-zinc-300 transition hover:border-volt/40 hover:text-volt">
                              <Download className="h-3 w-3" /> {view === "front" ? "Delantera" : view === "back" ? "Trasera" : view === "leftSleeve" ? "Manga izq." : "Manga der."} · PNG
                            </a>
                          ))}
                          {Object.keys(printFiles).length === 0 && <span className="text-[9px] text-zinc-600">Sin archivos de impresión (producto sin personalizar)</span>}
                          <span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] text-zinc-500">Coste: {formatMoney(item.costCents, item.currency)}</span>
                          {item.providerVariantId && <span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] text-zinc-500">Variante: {item.providerVariantId}</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Historial</h2>
            <ol className="mt-4 space-y-0">
              {order.events.map((event, index) => (
                <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < order.events.length - 1 && <span className="absolute left-[7px] top-4 h-full w-px bg-white/10" />}
                  <span className={`mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 ${index === order.events.length - 1 ? "border-volt bg-volt/20" : "border-white/20 bg-ink-900"}`} />
                  <div>
                    <p className="text-[11px] leading-5 text-zinc-300">{event.message}</p>
                    <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-zinc-600">{formatDateTime(event.createdAt)} · {STATUS_LABELS[event.status] ?? event.status}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {order.emails.length > 0 && (
            <section className="panel">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><Mail className="h-4 w-4 text-volt" /> Emails del pedido</h2>
              <div className="mt-3 space-y-2">
                {order.emails.map((email) => (
                  <div key={email.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-[11px] text-zinc-300">{email.subject}</div>
                      <div className="text-[9px] text-zinc-600">{email.to} · {formatDateTime(email.createdAt)}</div>
                    </div>
                    <span className={`badge shrink-0 ${email.status === "SENT" ? "border-volt/25 bg-volt/[0.07] text-volt" : email.status === "ERROR" ? "border-red-500/25 bg-red-500/[0.07] text-red-300" : "border-white/10 bg-white/5 text-zinc-400"}`}>
                      {STATUS_LABELS[email.status] ?? email.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          <OrderAdminPanel
            orderId={order.id}
            status={order.status}
            paymentStatus={order.paymentStatus}
            notes={order.notes}
            fulfillment={fulfillment ? {
              id: fulfillment.id,
              externalId: fulfillment.externalId,
              status: fulfillment.status,
              mode: fulfillment.mode,
              trackingNumber: fulfillment.trackingNumber,
              trackingUrl: fulfillment.trackingUrl,
              carrier: fulfillment.carrier,
            } : null}
          />

          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Resumen económico</h2>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-400"><dt>Subtotal</dt><dd>{formatMoney(order.subtotalCents, order.currency)}</dd></div>
              {order.personalizationCents > 0 && <div className="flex justify-between text-zinc-400"><dt>Personalización</dt><dd>{formatMoney(order.personalizationCents, order.currency)}</dd></div>}
              {order.discountCents > 0 && <div className="flex justify-between text-volt"><dt>Descuento</dt><dd>−{formatMoney(order.discountCents, order.currency)}</dd></div>}
              <div className="flex justify-between text-zinc-400"><dt>Envío</dt><dd>{order.shippingCents === 0 ? "Gratis" : formatMoney(order.shippingCents, order.currency)}</dd></div>
              <div className="flex justify-between text-zinc-400"><dt>IVA</dt><dd>{formatMoney(order.taxCents, order.currency)}</dd></div>
              <div className="flex justify-between border-t border-white/[0.08] pt-2 text-sm font-semibold text-white"><dt>Total</dt><dd>{formatMoney(order.totalCents, order.currency)}</dd></div>
              <div className="flex justify-between text-zinc-400"><dt>Coste producción</dt><dd>{formatMoney(order.costCents, order.currency)}</dd></div>
              <div className="flex justify-between pt-1 font-semibold text-volt"><dt>Beneficio bruto</dt><dd>{formatMoney(profit, order.currency)}</dd></div>
            </dl>
            <p className="mt-3 flex items-center gap-1.5 text-[10px] text-zinc-500"><CreditCard className="h-3 w-3 text-volt" /> {order.paidAt ? `Pagado el ${formatDateTime(order.paidAt)}` : "Pendiente de pago"}</p>
            {order.stripePaymentIntentId && <p className="mt-1 truncate text-[9px] text-zinc-600">PI: {order.stripePaymentIntentId}</p>}
          </section>

          <section className="panel">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><MapPin className="h-4 w-4 text-volt" /> Envío</h2>
            <address className="mt-3 text-xs not-italic leading-6 text-zinc-400">
              {address.firstName} {address.lastName}<br />
              {address.line1}{address.line2 ? <><br />{address.line2}</> : null}<br />
              {address.postalCode} {address.city}{address.state ? `, ${address.state}` : ""}<br />
              {address.country}<br />
              {address.phone || order.phone}
            </address>
            <a href={`mailto:${order.email}`} className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-volt hover:underline"><Mail className="h-3 w-3" /> {order.email}</a>
          </section>

          <section className="panel">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><UserRound className="h-4 w-4 text-volt" /> Cliente</h2>
            {order.user ? (
              <div className="mt-3 space-y-1 text-xs">
                <div className="font-semibold text-white">{order.user.name}</div>
                <div className="text-zinc-500">{order.user.email}</div>
                <div className="text-[10px] text-zinc-600">Registrado el {formatDateTime(order.user.createdAt)}</div>
                <Link href={`/admin/customers?q=${encodeURIComponent(order.user.email)}`} className="mt-2 inline-flex items-center gap-1 text-[10px] text-volt hover:underline">Ver ficha de cliente</Link>
              </div>
            ) : (
              <p className="mt-3 text-[11px] leading-5 text-zinc-500">Compra como invitado. El pedido queda accesible mediante el enlace con token enviado al cliente.</p>
            )}
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[10px] leading-4 text-zinc-500">
              <Palette className="mt-0.5 h-3.5 w-3.5 shrink-0 text-volt" /> Los diseños se guardan como snapshot inmutable dentro del pedido para producción.
            </div>
          </section>

          <Link href={`/admin/orders/${order.id}/invoice`} className="btn-secondary btn-sm w-full"><FileText className="h-3.5 w-3.5" /> Abrir factura imprimible</Link>
        </aside>
      </div>
    </div>
  );
}
