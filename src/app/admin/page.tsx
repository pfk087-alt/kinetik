import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  CreditCard,
  Euro,
  Package,
  Palette,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { buildMonthlySeries, sumSales } from "@/lib/admin";
import { formatMoney, formatPercent } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/constants";
import { printfulConfigured, s3Configured, smtpConfigured, stripeConfigured } from "@/lib/settings";
import { AdminRevenueChart } from "@/components/admin/revenue-chart";

export const metadata: Metadata = { title: "Resumen · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [paidOrders, recentOrders, customerCount, designCount, pendingCount, unpaidCount, webhookCount] = await Promise.all([
    prisma.order.findMany({
      where: { paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REFUNDED"] } },
      include: { items: { select: { name: true, quantity: true, lineTotalCents: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.findMany({
      include: { items: { select: { quantity: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.design.count(),
    prisma.order.count({ where: { status: { in: ["PAID", "IN_PRODUCTION"] } } }),
    prisma.order.count({ where: { paymentStatus: "UNPAID", status: { not: "CANCELLED" } } }),
    prisma.webhookEvent.count(),
  ]);

  const totals = sumSales(paidOrders);
  const series = buildMonthlySeries(paidOrders, 6);
  const unitsSold = paidOrders.reduce(
    (sum, order) => sum + order.items.reduce((lineSum, item) => lineSum + item.quantity, 0),
    0,
  );
  const last30Revenue = paidOrders
    .filter((order) => order.createdAt.getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000)
    .reduce((sum, order) => sum + order.totalCents, 0);

  const productMap = new Map<string, { name: string; quantity: number; revenueCents: number }>();
  for (const order of paidOrders) {
    for (const item of order.items) {
      const current = productMap.get(item.name) ?? { name: item.name, quantity: 0, revenueCents: 0 };
      current.quantity += item.quantity;
      current.revenueCents += item.lineTotalCents;
      productMap.set(item.name, current);
    }
  }
  const topProducts = Array.from(productMap.values()).sort((a, b) => b.revenueCents - a.revenueCents).slice(0, 5);

  const integrations = [
    { name: "Stripe", configured: stripeConfigured(), note: "Pagos reales con tarjeta" },
    { name: "Printful", configured: printfulConfigured(), note: "Producción bajo demanda" },
    { name: "Almacenamiento S3", configured: s3Configured(), note: "Archivos en la nube" },
    { name: "SMTP", configured: smtpConfigured(), note: "Emails transaccionales" },
  ];

  const stats = [
    {
      label: "Ingresos totales",
      value: formatMoney(totals.revenueCents),
      note: `${formatMoney(last30Revenue)} últimos 30 días`,
      icon: Euro,
    },
    {
      label: "Beneficio bruto",
      value: formatMoney(totals.profitCents),
      note: `Margen ${formatPercent(totals.marginPercent)}`,
      icon: TrendingUp,
    },
    {
      label: "Pedidos pagados",
      value: String(totals.orders),
      note: `${unitsSold} unidades vendidas`,
      icon: ShoppingBag,
    },
    {
      label: "Ticket medio",
      value: formatMoney(totals.averageOrderCents),
      note: "Sobre pedidos pagados",
      icon: CreditCard,
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="eyebrow">Centro de control</div>
          <h1 className="display mt-2 text-3xl text-white md:text-4xl">Resumen del negocio</h1>
          <p className="mt-2 max-w-xl text-xs leading-5 text-zinc-500">
            Ventas, producción y configuración de la tienda en un solo lugar. Los datos se calculan en tiempo real.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products/new" className="btn-secondary btn-sm"><Boxes className="h-3.5 w-3.5" /> Nuevo producto</Link>
          <Link href="/admin/orders" className="btn-primary btn-sm">Ver pedidos <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4 p-5">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-volt/[0.08] text-volt">
              <stat.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{stat.label}</div>
              <div className="display mt-1 truncate text-2xl font-semibold text-white">{stat.value}</div>
              <div className="text-[10px] text-zinc-600">{stat.note}</div>
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <section className="panel">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Evolución de ventas</h2>
              <p className="mt-1 text-[11px] text-zinc-500">Ingresos y beneficio bruto de los últimos 6 meses</p>
            </div>
            <div className="flex items-center gap-4 text-[10px] text-zinc-500">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full bg-volt" /> Ingresos</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded-full bg-[#6EA8FF]" /> Beneficio</span>
            </div>
          </div>
          <div className="mt-5">
            <AdminRevenueChart data={series} />
          </div>
        </section>

        <section className="panel">
          <h2 className="font-display text-lg font-semibold text-white">Estado operativo</h2>
          <div className="mt-4 space-y-2.5">
            {[
              { icon: Truck, label: "Pedidos en producción", value: pendingCount, href: "/admin/orders?status=IN_PRODUCTION" },
              { icon: AlertTriangle, label: "Pedidos sin pagar", value: unpaidCount, href: "/admin/orders?status=PENDING" },
              { icon: Users, label: "Clientes registrados", value: customerCount, href: "/admin/customers" },
              { icon: Palette, label: "Diseños guardados", value: designCount, href: "/admin/designs" },
              { icon: Package, label: "Webhooks recibidos", value: webhookCount, href: "/admin/integrations" },
            ].map((item) => (
              <Link key={item.label} href={item.href} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3 transition hover:border-white/15 hover:bg-white/[0.04]">
                <span className="flex items-center gap-2.5 text-[11px] text-zinc-400"><item.icon className="h-3.5 w-3.5 text-volt" /> {item.label}</span>
                <span className="flex items-center gap-2 text-sm font-semibold text-white">{item.value}<ArrowUpRight className="h-3 w-3 text-zinc-600" /></span>
              </Link>
            ))}
          </div>

          <h3 className="mt-6 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Integraciones</h3>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {integrations.map((integration) => (
              <div key={integration.name} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                  {integration.configured ? <CheckCircle2 className="h-3.5 w-3.5 text-volt" /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />}
                  {integration.name}
                </div>
                <p className="mt-1 text-[9px] leading-4 text-zinc-500">{integration.configured ? integration.note : "Sin configurar · modo prueba"}</p>
              </div>
            ))}
          </div>
          <Link href="/admin/integrations" className="mt-3 inline-flex items-center gap-1 text-[10px] text-volt hover:underline">
            Ver configuración <ArrowRight className="h-3 w-3" />
          </Link>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <section className="panel">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Últimos pedidos</h2>
            <Link href="/admin/orders" className="text-[10px] text-zinc-400 hover:text-volt">Ver todos</Link>
          </div>
          <div className="table-wrap mt-4">
            <table className="admin-table min-w-[620px]">
              <thead>
                <tr><th>Pedido</th><th>Cliente</th><th>Fecha</th><th>Total</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {recentOrders.length === 0 && (
                  <tr><td colSpan={5} className="py-8 text-center text-xs text-zinc-500">Todavía no hay pedidos.</td></tr>
                )}
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link href={`/admin/orders/${order.id}`} className="font-display text-xs font-semibold text-white hover:text-volt">{order.orderNumber}</Link>
                      <div className="text-[9px] text-zinc-600">{order.items.reduce((sum, item) => sum + item.quantity, 0)} ud.</div>
                    </td>
                    <td>
                      <div className="text-xs text-zinc-300">{order.customerName}</div>
                      <div className="text-[9px] text-zinc-600">{order.email}</div>
                    </td>
                    <td className="text-[11px] text-zinc-500">{formatDate(order.createdAt)}</td>
                    <td className="text-xs font-semibold text-white">{formatMoney(order.totalCents, order.currency)}</td>
                    <td><span className={`badge ${STATUS_STYLES[order.status] ?? "border-white/10 bg-white/5 text-zinc-400"}`}>{STATUS_LABELS[order.status] ?? order.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2 className="font-display text-lg font-semibold text-white">Más vendidos</h2>
          <p className="mt-1 text-[11px] text-zinc-500">Por ingresos acumulados</p>
          <div className="mt-4 space-y-3">
            {topProducts.length === 0 && <p className="text-xs text-zinc-500">Aún no hay ventas registradas.</p>}
            {topProducts.map((product, index) => {
              const max = topProducts[0]?.revenueCents || 1;
              return (
                <div key={product.name}>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate text-zinc-300"><span className="mr-2 text-zinc-600">{String(index + 1).padStart(2, "0")}</span>{product.name}</span>
                    <span className="shrink-0 font-semibold text-white">{formatMoney(product.revenueCents)}</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-volt/70" style={{ width: `${Math.max(4, Math.round((product.revenueCents / max) * 100))}%` }} />
                  </div>
                  <div className="mt-1 text-[9px] text-zinc-600">{product.quantity} unidades</div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {integrations.some((integration) => !integration.configured) && (
        <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <h2 className="text-sm font-semibold text-amber-200">Configuración pendiente en modo de pruebas</h2>
              <p className="mt-1 text-[11px] leading-5 text-amber-100/60">
                La tienda funciona de extremo a extremo con pagos simulados, producción simulada, almacenamiento local y emails registrados en base de datos.
                Añade las claves en <code className="rounded bg-black/20 px-1">.env</code> para activar los servicios reales. Consulta la guía en Integraciones.
              </p>
              <Link href="/admin/integrations" className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200 hover:underline">
                Abrir integraciones <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
