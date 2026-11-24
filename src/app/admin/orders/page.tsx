import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download, Filter, Search, ShoppingBag, Truck, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { ORDER_STATUSES, STATUS_LABELS, STATUS_STYLES } from "@/lib/constants";
import { adminParse } from "@/lib/admin";

export const metadata: Metadata = { title: "Pedidos · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; payment?: string }>;
}) {
  const { q = "", status = "all", payment = "all" } = await searchParams;

  const where = {
    ...(status !== "all" && ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number]) ? { status } : {}),
    ...(payment !== "all" ? { paymentStatus: payment } : {}),
    ...(q.trim()
      ? {
          OR: [
            { orderNumber: { contains: q.trim() } },
            { email: { contains: q.trim() } },
            { customerName: { contains: q.trim() } },
          ],
        }
      : {}),
  };

  const [orders, grouped, paidTotals] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        items: { select: { quantity: true, name: true } },
        fulfillments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
      take: 80,
    }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.order.aggregate({
      where: { paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REFUNDED"] } },
      _sum: { totalCents: true },
      _count: { _all: true },
    }),
  ]);

  const countFor = (key: string) => grouped.find((entry) => entry.status === key)?._count._all ?? 0;
  const totalOrders = grouped.reduce((sum, entry) => sum + entry._count._all, 0);

  const chips = [
    { key: "all", label: "Todos", count: totalOrders },
    ...ORDER_STATUSES.map((key) => ({ key, label: STATUS_LABELS[key] ?? key, count: countFor(key) })),
  ];

  function hrefFor(next: Partial<{ q: string; status: string; payment: string }>) {
    const params = new URLSearchParams();
    const nextQuery = next.q ?? q;
    const nextStatus = next.status ?? status;
    const nextPayment = next.payment ?? payment;
    if (nextQuery) params.set("q", nextQuery);
    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    if (nextPayment && nextPayment !== "all") params.set("payment", nextPayment);
    const suffix = params.toString();
    return `/admin/orders${suffix ? `?${suffix}` : ""}`;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="eyebrow">Operaciones</div>
          <h1 className="display mt-2 text-3xl text-white md:text-4xl">Pedidos</h1>
          <p className="mt-2 text-xs text-zinc-500">Revisa pagos, archivos de producción, envíos y estados de fabricación.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="card flex items-center gap-3 px-4 py-2.5">
            <Wallet className="h-4 w-4 text-volt" />
            <div>
              <div className="text-[9px] uppercase tracking-[0.14em] text-zinc-500">Ingresos pagados</div>
              <div className="text-sm font-semibold text-white">{formatMoney(paidTotals._sum.totalCents ?? 0)}</div>
            </div>
          </div>
          <div className="card flex items-center gap-3 px-4 py-2.5">
            <ShoppingBag className="h-4 w-4 text-volt" />
            <div>
              <div className="text-[9px] uppercase tracking-[0.14em] text-zinc-500">Pedidos pagados</div>
              <div className="text-sm font-semibold text-white">{paidTotals._count._all}</div>
            </div>
          </div>
          <Link href="/admin/sales" className="btn-secondary btn-sm"><Download className="h-3.5 w-3.5" /> Ventas</Link>
        </div>
      </header>

      <section className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
        {chips.map((chip) => (
          <Link
            key={chip.key}
            href={hrefFor({ status: chip.key })}
            className={`chip shrink-0 ${status === chip.key ? "chip-active" : ""}`}
          >
            {chip.label} <span className="text-[9px] opacity-60">{chip.count}</span>
          </Link>
        ))}
      </section>

      <section className="panel">
        <form action="/admin/orders" className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input name="q" defaultValue={q} placeholder="Buscar por nº de pedido, email o cliente…" className="input py-2.5 pl-9 text-xs" />
          </div>
          <select name="status" defaultValue={status} className="select py-2.5 text-xs sm:max-w-[190px]">
            <option value="all">Todos los estados</option>
            {ORDER_STATUSES.map((key) => <option key={key} value={key}>{STATUS_LABELS[key]}</option>)}
          </select>
          <select name="payment" defaultValue={payment} className="select py-2.5 text-xs sm:max-w-[170px]">
            <option value="all">Cualquier pago</option>
            <option value="PAID">Pagado</option>
            <option value="UNPAID">Sin pagar</option>
            <option value="FAILED">Pago fallido</option>
            <option value="REFUNDED">Reembolsado</option>
          </select>
          <button type="submit" className="btn-secondary btn-sm"><Filter className="h-3.5 w-3.5" /> Filtrar</button>
        </form>

        <div className="table-wrap mt-4">
          <table className="admin-table min-w-[1040px]">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Artículos</th>
                <th>Total</th>
                <th>Pago</th>
                <th>Estado</th>
                <th>Producción</th>
                <th className="text-right">Ver</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <tr><td colSpan={9} className="py-10 text-center text-xs text-zinc-500">No hay pedidos que coincidan con la búsqueda.</td></tr>
              )}
              {orders.map((order) => {
                const fulfillment = order.fulfillments[0];
                const address = adminParse<{ city?: string; country?: string }>(order.shippingAddress, {});
                const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
                return (
                  <tr key={order.id}>
                    <td>
                      <Link href={`/admin/orders/${order.id}`} className="font-display text-xs font-semibold text-white hover:text-volt">{order.orderNumber}</Link>
                      <div className="mt-0.5 text-[9px] text-zinc-600">{order.paymentProvider === "stripe" ? "Stripe" : "Pago test"}</div>
                    </td>
                    <td>
                      <div className="text-xs text-zinc-200">{order.customerName}</div>
                      <div className="text-[9px] text-zinc-600">{order.email}</div>
                      <div className="text-[9px] text-zinc-600">{address.city}{address.country ? `, ${address.country}` : ""}</div>
                    </td>
                    <td className="text-[11px] text-zinc-500">{formatDate(order.createdAt)}</td>
                    <td className="text-[11px] text-zinc-400">{units} ud.<div className="text-[9px] text-zinc-600">{order.items.length} {order.items.length === 1 ? "línea" : "líneas"}</div></td>
                    <td className="text-xs font-semibold text-white">{formatMoney(order.totalCents, order.currency)}</td>
                    <td>
                      <span className={`badge ${order.paymentStatus === "PAID" ? "border-volt/25 bg-volt/[0.07] text-volt" : order.paymentStatus === "UNPAID" ? "border-amber-400/25 bg-amber-400/[0.07] text-amber-300" : "border-white/10 bg-white/5 text-zinc-400"}`}>
                        {STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
                      </span>
                    </td>
                    <td><span className={`badge ${STATUS_STYLES[order.status] ?? "border-white/10 bg-white/5 text-zinc-400"}`}>{STATUS_LABELS[order.status] ?? order.status}</span></td>
                    <td>
                      {fulfillment ? (
                        <div className="text-[10px] leading-4 text-zinc-400">
                          <span className="flex items-center gap-1"><Truck className="h-3 w-3 text-volt" /> {fulfillment.status}</span>
                          <span className="text-[9px] text-zinc-600">{fulfillment.mode === "test" ? "Modo prueba" : fulfillment.externalId}</span>
                        </div>
                      ) : (
                        <span className="text-[9px] text-zinc-600">Sin crear</span>
                      )}
                    </td>
                    <td className="text-right">
                      <Link href={`/admin/orders/${order.id}`} className="inline-flex items-center gap-1 text-[10px] text-zinc-400 transition hover:text-volt">Abrir <ArrowRight className="h-3 w-3" /></Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[10px] text-zinc-600">Mostrando {orders.length} pedidos · máximo 80 por búsqueda. Usa los filtros para acotar.</p>
      </section>
    </div>
  );
}
