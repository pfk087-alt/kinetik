import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, Euro, FileText, Percent, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { buildMonthlySeries, sumSales } from "@/lib/admin";
import { formatMoney, formatPercent } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { AdminRevenueChart } from "@/components/admin/revenue-chart";
import { SalesExport, type SalesExportRow } from "@/components/admin/sales-export";

export const metadata: Metadata = { title: "Ventas y facturación · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminSalesPage() {
  const orders = await prisma.order.findMany({
    where: { paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REFUNDED"] } },
    select: {
      id: true,
      orderNumber: true,
      customerName: true,
      email: true,
      totalCents: true,
      taxCents: true,
      shippingCents: true,
      costCents: true,
      status: true,
      createdAt: true,
      currency: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const totals = sumSales(orders);
  const series = buildMonthlySeries(orders, 12);
  const recent = orders.slice(0, 40);
  const exportRows: SalesExportRow[] = orders.map((order) => ({
    orderNumber: order.orderNumber,
    date: order.createdAt.toISOString().slice(0, 10),
    customer: order.customerName,
    email: order.email,
    totalCents: order.totalCents,
    taxCents: order.taxCents,
    costCents: order.costCents,
    profitCents: order.totalCents - order.taxCents - order.shippingCents - order.costCents,
    status: order.status,
  }));

  const paidThisMonth = (() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return orders.filter((order) => order.createdAt >= start).reduce((sum, order) => sum + order.totalCents, 0);
  })();

  const stats = [
    { icon: Euro, label: "Ingresos brutos", value: formatMoney(totals.revenueCents), note: `IVA incluido · ${formatMoney(totals.taxCents)}` },
    { icon: TrendingUp, label: "Beneficio bruto", value: formatMoney(totals.profitCents), note: `Margen ${formatPercent(totals.marginPercent)}` },
    { icon: Percent, label: "Ticket medio", value: formatMoney(totals.averageOrderCents), note: `${totals.orders} pedidos pagados` },
    { icon: BarChart3, label: "Este mes", value: formatMoney(paidThisMonth), note: "Ingresos acumulados" },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="eyebrow">Finanzas</div>
          <h1 className="display mt-2 text-3xl text-white md:text-4xl">Ventas y facturación</h1>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
            Ingresos, costes, IVA y beneficio calculados a partir de los pedidos pagados. Exporta los datos o abre cualquier factura.
          </p>
        </div>
        <SalesExport rows={exportRows} />
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4 p-5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-volt/[0.08] text-volt"><stat.icon className="h-4 w-4" /></div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{stat.label}</div>
              <div className="display text-xl font-semibold text-white">{stat.value}</div>
              <div className="text-[10px] text-zinc-600">{stat.note}</div>
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <section className="panel">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Ingresos últimos 12 meses</h2>
              <p className="mt-1 text-[11px] text-zinc-500">Comparativa de ingresos y beneficio bruto</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-zinc-500">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full bg-volt" /> Ingresos</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full bg-[#6EA8FF]" /> Beneficio</span>
            </div>
          </div>
          <div className="mt-5"><AdminRevenueChart data={series} /></div>
        </section>

        <section className="panel">
          <h2 className="font-display text-lg font-semibold text-white">Desglose mensual</h2>
          <div className="mt-4 space-y-3">
            {series.map((month) => (
              <div key={month.key}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">{month.label} <span className="text-[9px] text-zinc-600">· {month.orders} pedidos</span></span>
                  <span className="font-semibold text-white">{formatMoney(month.revenueCents)}</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full bg-volt/70" style={{ width: `${Math.min(100, Math.round((month.revenueCents / Math.max(1, ...series.map((entry) => entry.revenueCents))) * 100))}%` }} />
                </div>
                <div className="mt-0.5 text-[9px] text-zinc-600">Beneficio {formatMoney(month.profitCents)}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Facturas emitidas</h2>
            <p className="mt-1 text-[11px] text-zinc-500">Pedidos pagados. Cada factura es imprimible y descargable en PDF desde el navegador.</p>
          </div>
          <Link href="/admin/orders?payment=PAID" className="text-[10px] text-zinc-400 hover:text-volt">Ver todos los pedidos pagados</Link>
        </div>

        <div className="table-wrap mt-4">
          <table className="admin-table min-w-[900px]">
            <thead>
              <tr><th>Factura</th><th>Fecha</th><th>Cliente</th><th>Base</th><th>IVA</th><th>Total</th><th>Beneficio</th><th className="text-right">Documento</th></tr>
            </thead>
            <tbody>
              {recent.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-xs text-zinc-500">Aún no hay pedidos pagados.</td></tr>}
              {recent.map((order) => (
                <tr key={order.id}>
                  <td className="font-display text-xs font-semibold text-white">F-{order.orderNumber}</td>
                  <td className="text-[11px] text-zinc-500">{formatDate(order.createdAt)}</td>
                  <td>
                    <div className="text-xs text-zinc-300">{order.customerName}</div>
                    <div className="text-[9px] text-zinc-600">{order.email}</div>
                  </td>
                  <td className="text-[11px] text-zinc-400">{formatMoney(order.totalCents - order.taxCents, order.currency)}</td>
                  <td className="text-[11px] text-zinc-400">{formatMoney(order.taxCents, order.currency)}</td>
                  <td className="text-xs font-semibold text-white">{formatMoney(order.totalCents, order.currency)}</td>
                  <td className="text-[11px] text-volt">{formatMoney(order.totalCents - order.taxCents - order.shippingCents - order.costCents, order.currency)}</td>
                  <td className="text-right">
                    <Link href={`/admin/orders/${order.id}/invoice`} className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-volt">
                      <FileText className="h-3 w-3" /> Factura <ArrowRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[10px] text-zinc-600">Mostrando las {recent.length} facturas más recientes de {orders.length} pedidos pagados. El CSV incluye el histórico completo.</p>
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <h2 className="text-xs font-semibold text-white">Nota contable</h2>
        <p className="mt-1 text-[10px] leading-5 text-zinc-500">
          El beneficio bruto mostrado resta IVA, envío y coste de producción, pero no gastos generales, comisiones de Stripe ni devoluciones.
          Los pedidos cancelados o reembolsados se excluyen. Configura los datos fiscales de tu empresa mediante las variables{" "}
          <code className="text-zinc-400">COMPANY_NAME</code>, <code className="text-zinc-400">COMPANY_TAX_ID</code>,{" "}
          <code className="text-zinc-400">COMPANY_ADDRESS</code> y <code className="text-zinc-400">COMPANY_EMAIL</code>.
        </p>
      </section>
    </div>
  );
}
