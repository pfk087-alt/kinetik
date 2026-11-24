import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, Search, ShieldCheck, UserRound, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/pricing";
import { formatDate, formatDateTime, initials } from "@/lib/utils";

export const metadata: Metadata = { title: "Clientes · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const term = q.trim();

  const [users, guests, totalUsers, guestOrdersCount] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: "CUSTOMER",
        ...(term ? { OR: [{ name: { contains: term } }, { email: { contains: term } }] } : {}),
      },
      include: {
        orders: { select: { totalCents: true, paymentStatus: true, status: true } },
        _count: { select: { designs: true, orders: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.order.groupBy({
      by: ["email"],
      where: { userId: null, ...(term ? { OR: [{ email: { contains: term } }, { customerName: { contains: term } }] } : {}) },
      _sum: { totalCents: true },
      _count: { _all: true },
      _max: { createdAt: true },
      orderBy: { _max: { createdAt: "desc" } },
      take: 40,
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.count({ where: { userId: null } }),
  ]);

  const rows = users.map((user) => {
    const paid = user.orders.filter((order) => order.paymentStatus === "PAID" && !["CANCELLED", "REFUNDED"].includes(order.status));
    return {
      ...user,
      spentCents: paid.reduce((sum, order) => sum + order.totalCents, 0),
      paidOrders: paid.length,
    };
  });

  const totalSpent = rows.reduce((sum, row) => sum + row.spentCents, 0);
  const registeredWithOrders = rows.filter((row) => row.paidOrders > 0).length;
  const averageLifetime = registeredWithOrders > 0 ? Math.round(totalSpent / registeredWithOrders) : 0;

  const stats = [
    { icon: Users, label: "Clientes registrados", value: String(totalUsers), note: "Cuentas activas" },
    { icon: UserRound, label: "Con compras", value: String(registeredWithOrders), note: "Al menos un pedido pagado" },
    { icon: Mail, label: "Pedidos de invitados", value: String(guestOrdersCount), note: "Sin cuenta creada" },
    { icon: ShieldCheck, label: "Valor medio", value: formatMoney(averageLifetime), note: "Gasto por cliente comprador" },
  ];

  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">CRM</div>
        <h1 className="display mt-2 text-3xl text-white md:text-4xl">Clientes</h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
          Consulta el histórico de compras, los diseños guardados y los pedidos realizados como invitado.
        </p>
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

      <section className="panel">
        <form action="/admin/customers" className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input name="q" defaultValue={q} placeholder="Buscar por nombre o email…" className="input py-2.5 pl-9 text-xs" />
          </div>
          <button type="submit" className="btn-secondary btn-sm">Buscar clientes</button>
        </form>

        <div className="table-wrap mt-4">
          <table className="admin-table min-w-[840px]">
            <thead>
              <tr><th>Cliente</th><th>Pedidos</th><th>Gasto total</th><th>Diseños</th><th>Registro</th><th className="text-right">Acciones</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-xs text-zinc-500">No hay clientes registrados que coincidan.</td></tr>}
              {rows.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-volt/10 text-[10px] font-bold text-volt">{initials(user.name)}</span>
                      <div>
                        <div className="text-xs font-semibold text-white">{user.name}</div>
                        <div className="text-[10px] text-zinc-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="text-[11px] text-zinc-400">{user.paidOrders} pagados<div className="text-[9px] text-zinc-600">{user._count.orders} totales</div></td>
                  <td className="text-xs font-semibold text-white">{formatMoney(user.spentCents)}</td>
                  <td className="text-[11px] text-zinc-400">{user._count.designs}</td>
                  <td className="text-[11px] text-zinc-500">{formatDate(user.createdAt)}</td>
                  <td className="text-right">
                    <Link href={`/admin/orders?q=${encodeURIComponent(user.email)}`} className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-volt">Pedidos <ArrowRight className="h-3 w-3" /></Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2 className="font-display text-lg font-semibold text-white">Clientes invitados</h2>
        <p className="mt-1 text-[11px] text-zinc-500">Pedidos realizados sin crear cuenta. Se agrupan por email.</p>
        <div className="table-wrap mt-4">
          <table className="admin-table min-w-[700px]">
            <thead>
              <tr><th>Email</th><th>Pedidos</th><th>Importe total</th><th>Último pedido</th><th className="text-right">Acciones</th></tr>
            </thead>
            <tbody>
              {guests.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-xs text-zinc-500">No hay pedidos de invitados.</td></tr>}
              {guests.map((guest) => (
                <tr key={guest.email}>
                  <td className="text-xs text-zinc-200">{guest.email}</td>
                  <td className="text-[11px] text-zinc-400">{guest._count._all}</td>
                  <td className="text-xs font-semibold text-white">{formatMoney(guest._sum.totalCents ?? 0)}</td>
                  <td className="text-[11px] text-zinc-500">{guest._max.createdAt ? formatDateTime(guest._max.createdAt) : "—"}</td>
                  <td className="text-right">
                    <Link href={`/admin/orders?q=${encodeURIComponent(guest.email)}`} className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-volt">Ver pedidos <ArrowRight className="h-3 w-3" /></Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
