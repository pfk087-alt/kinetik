import type { Metadata } from "next";
import { Boxes, PackageCheck, Star, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/pricing";
import { AdminProductsTable, type AdminProductRow } from "@/components/admin/products-table";

export const metadata: Metadata = { title: "Productos · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    include: { _count: { select: { orderItems: true, designs: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const rows: AdminProductRow[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category,
    basePriceCents: product.basePriceCents,
    costCents: product.costCents,
    primaryColor: product.primaryColor,
    active: product.active,
    featured: product.featured,
    badge: product.badge,
    updatedAt: product.updatedAt.toISOString(),
    orderItems: product._count.orderItems,
    designs: product._count.designs,
  }));

  const active = products.filter((product) => product.active).length;
  const featured = products.filter((product) => product.featured).length;
  const averageMargin =
    products.length > 0
      ? products.reduce((sum, product) => sum + (product.basePriceCents > 0 ? ((product.basePriceCents - product.costCents) / product.basePriceCents) * 100 : 0), 0) / products.length
      : 0;
  const inventoryValue = products.reduce((sum, product) => sum + product.costCents, 0);

  const stats = [
    { icon: Boxes, label: "Productos", value: String(products.length), note: `${active} activos` },
    { icon: Star, label: "Destacados", value: String(featured), note: "En portada y catálogo" },
    { icon: TrendingUp, label: "Margen medio", value: `${averageMargin.toFixed(1)} %`, note: "Sobre precio de venta" },
    { icon: PackageCheck, label: "Coste medio", value: formatMoney(Math.round(inventoryValue / Math.max(1, products.length))), note: "Coste base por prenda" },
  ];

  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">Catálogo</div>
        <h1 className="display mt-2 text-3xl text-white md:text-4xl">Productos</h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
          Gestiona precios, costes, márgenes, variantes y la información que se muestra en la tienda. Los cambios se aplican al instante.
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
        <AdminProductsTable products={rows} />
      </section>
    </div>
  );
}
