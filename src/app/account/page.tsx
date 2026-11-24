import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Download, Package, Sparkles, Palette, ShoppingBag, Truck } from "lucide-react";
import { getSessionWithUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { STATUS_LABELS, STATUS_STYLES, type CategoryKey } from "@/lib/constants";
import { DesignPreview } from "@/components/design-preview";
import { LogoutButton } from "@/components/account-actions";
import { ReuseDesignLink } from "@/components/reuse-design-link";
import type { DesignDocument } from "@/lib/design";

export const metadata: Metadata = { title: "Mi cuenta" };
export const dynamic = "force-dynamic";

function parse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export default async function AccountPage() {
  const session = await getSessionWithUser();
  if (!session) redirect("/login?redirect=/account");

  const [orders, designs] = await Promise.all([
    prisma.order.findMany({
      where: { userId: session.id },
      include: { items: true, fulfillments: { orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.design.findMany({
      where: { userId: session.id },
      include: { product: true },
      orderBy: { updatedAt: "desc" },
      take: 12,
    }),
  ]);

  const totalSpent = orders.filter((order) => order.paymentStatus === "PAID").reduce((sum, order) => sum + order.totalCents, 0);
  const activeOrders = orders.filter((order) => !["DELIVERED", "CANCELLED", "REFUNDED"].includes(order.status)).length;

  return (
    <div className="container-x py-10 md:py-14">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="eyebrow">Área de cliente</div>
          <h1 className="display mt-2 text-4xl text-white md:text-5xl">Hola, {session.name.split(" ")[0]}.</h1>
          <p className="mt-2 text-xs text-zinc-500">{session.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {session.role === "ADMIN" && <Link href="/admin" className="btn-primary btn-sm">Panel de administración <ArrowRight className="h-3.5 w-3.5" /></Link>}
          <Link href="/customize" className="btn-secondary btn-sm"><Palette className="h-3.5 w-3.5" /> Nuevo diseño</Link>
          <LogoutButton />
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Package, label: "Pedidos totales", value: String(orders.length), note: `${activeOrders} activos` },
          { icon: ShoppingBag, label: "Total comprado", value: formatMoney(totalSpent), note: "Pedidos pagados" },
          { icon: Sparkles, label: "Diseños guardados", value: String(designs.length), note: "Reutilizables" },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4 p-5">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-volt/[0.08] text-volt"><stat.icon className="h-5 w-5" /></div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{stat.label}</div>
              <div className="mt-0.5 display text-xl font-semibold text-white">{stat.value}</div>
              <div className="text-[10px] text-zinc-600">{stat.note}</div>
            </div>
          </div>
        ))}
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-white">Mis pedidos</h2>
          <Link href="/shop" className="text-[11px] text-zinc-400 hover:text-volt">Seguir comprando</Link>
        </div>
        {orders.length === 0 ? (
          <div className="card mt-4 p-10 text-center">
            <Package className="mx-auto h-7 w-7 text-zinc-600" />
            <p className="mt-3 text-sm text-zinc-400">Todavía no has realizado ningún pedido.</p>
            <Link href="/customize" className="btn-primary mt-5">Crear mi primer diseño</Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {orders.map((order) => {
              const fulfillment = order.fulfillments[0];
              return (
                <Link key={order.id} href={`/orders/${order.orderNumber}`} className="card block p-4 transition hover:border-white/15">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-semibold text-white">{order.orderNumber}</span>
                        <span className={`badge ${STATUS_STYLES[order.status] ?? "border-white/10 bg-white/5 text-zinc-400"}`}>{STATUS_LABELS[order.status] ?? order.status}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-500">
                        {formatDate(order.createdAt)} · {order.items.length} {order.items.length === 1 ? "artículo" : "artículos"} · {order.items.reduce((sum, item) => sum + item.quantity, 0)} ud.
                      </div>
                      {fulfillment?.trackingNumber && (
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-volt"><Truck className="h-3 w-3" /> Seguimiento: {fulfillment.trackingNumber}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-semibold text-white">{formatMoney(order.totalCents, order.currency)}</span>
                      <ArrowRight className="h-4 w-4 text-zinc-600" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-white">Mis diseños</h2>
          <Link href="/customize" className="text-[11px] text-zinc-400 hover:text-volt">Crear otro</Link>
        </div>
        {designs.length === 0 ? (
          <div className="card mt-4 p-10 text-center">
            <Palette className="mx-auto h-7 w-7 text-zinc-600" />
            <p className="mt-3 text-sm text-zinc-400">Guarda un diseño desde el editor para verlo aquí.</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {designs.map((design) => {
              const doc = parse<DesignDocument | null>(design.data, null);
              const printFiles = parse<Record<string, string>>(design.printFiles, {});
              const category = design.product.category as CategoryKey;
              return (
                <div key={design.id} className="card overflow-hidden">
                  <div className="relative aspect-[4/5] bg-gradient-to-b from-ink-800 to-ink-900">
                    <DesignPreview
                      category={category}
                      colorHex={doc?.garmentColor ?? design.product.primaryColor}
                      design={doc}
                      printFiles={printFiles}
                      className="h-full w-full"
                    />
                    <span className="absolute left-3 top-3 badge border-white/10 bg-ink-950/60 text-zinc-400 backdrop-blur">{design.status === "ORDERED" ? "Pedido" : "Borrador"}</span>
                  </div>
                  <div className="p-4">
                    <div className="text-xs font-semibold text-white">{design.product.name}</div>
                    <div className="mt-1 text-[10px] text-zinc-500">Actualizado {formatDate(design.updatedAt)}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {Object.entries(printFiles).map(([view, url]) => (
                        <a key={view} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-volt hover:underline">
                          <Download className="h-3 w-3" /> {view === "front" ? "Delantera" : view === "back" ? "Trasera" : "Manga"}
                        </a>
                      ))}
                      <ReuseDesignLink productId={design.productId} design={doc} className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-white">
                        Reutilizar <ArrowRight className="h-3 w-3" />
                      </ReuseDesignLink>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
