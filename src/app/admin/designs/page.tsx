import type { Metadata } from "next";
import Link from "next/link";
import { Download, Palette, Search, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";
import { adminParse } from "@/lib/admin";
import { DesignPreview } from "@/components/design-preview";
import { ReuseDesignLink } from "@/components/reuse-design-link";
import type { DesignDocument } from "@/lib/design";
import type { CategoryKey } from "@/lib/constants";

export const metadata: Metadata = { title: "Diseños · Admin" };
export const dynamic = "force-dynamic";

const statusStyles: Record<string, string> = {
  ORDERED: "border-volt/25 bg-volt/[0.07] text-volt",
  DRAFT: "border-white/10 bg-white/5 text-zinc-400",
  ARCHIVED: "border-white/10 bg-white/5 text-zinc-600",
};

export default async function AdminDesignsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q = "", status = "all" } = await searchParams;
  const term = q.trim();

  const [designs, grouped, total] = await Promise.all([
    prisma.design.findMany({
      where: {
        ...(status !== "all" ? { status } : {}),
        ...(term
          ? {
              OR: [
                { name: { contains: term } },
                { product: { name: { contains: term } } },
                { user: { email: { contains: term } } },
                { user: { name: { contains: term } } },
              ],
            }
          : {}),
      },
      include: { product: { select: { id: true, name: true, category: true, primaryColor: true } }, user: { select: { name: true, email: true } } },
      orderBy: { updatedAt: "desc" },
      take: 60,
    }),
    prisma.design.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.design.count(),
  ]);

  const countFor = (key: string) => grouped.find((entry) => entry.status === key)?._count._all ?? 0;
  const withFiles = designs.filter((design) => Object.keys(adminParse<Record<string, string>>(design.printFiles, {})).length > 0).length;

  function hrefFor(nextStatus: string) {
    const params = new URLSearchParams();
    if (term) params.set("q", term);
    if (nextStatus !== "all") params.set("status", nextStatus);
    const suffix = params.toString();
    return `/admin/designs${suffix ? `?${suffix}` : ""}`;
  }

  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">Creatividad</div>
        <h1 className="display mt-2 text-3xl text-white md:text-4xl">Diseños</h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
          Biblioteca de diseños guardados y pedidos. Descarga los PNG de producción para revisarlos o reimprimirlos.
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Diseños totales", value: total, note: "Guardados y pedidos" },
          { label: "Con archivos de impresión", value: withFiles, note: "PNG listos en esta vista" },
          { label: "Convertidos en pedido", value: countFor("ORDERED"), note: "Vinculados a una compra" },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4 p-5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-volt/[0.08] text-volt"><Palette className="h-4 w-4" /></div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{stat.label}</div>
              <div className="display text-xl font-semibold text-white">{stat.value}</div>
              <div className="text-[10px] text-zinc-600">{stat.note}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form action="/admin/designs" className="flex flex-1 flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input name="q" defaultValue={q} placeholder="Buscar por diseño, producto o cliente…" className="input py-2.5 pl-9 text-xs" />
            </div>
            <input type="hidden" name="status" value={status} />
            <button type="submit" className="btn-secondary btn-sm">Buscar</button>
          </form>
          <div className="flex flex-wrap gap-2">
            {["all", "ORDERED", "DRAFT", "ARCHIVED"].map((key) => (
              <Link key={key} href={hrefFor(key)} className={`chip ${status === key ? "chip-active" : ""}`}>
                {key === "all" ? "Todos" : STATUS_LABELS[key] ?? key}
                <span className="text-[9px] opacity-60">{key === "all" ? total : countFor(key)}</span>
              </Link>
            ))}
          </div>
        </div>

        {designs.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 py-16 text-center">
            <Palette className="mx-auto h-7 w-7 text-zinc-600" />
            <p className="mt-3 text-xs text-zinc-500">No hay diseños que coincidan con los filtros.</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {designs.map((design) => {
              const doc = adminParse<DesignDocument | null>(design.data, null);
              const printFiles = adminParse<Record<string, string>>(design.printFiles, {});
              const category = (design.product.category ?? doc?.category ?? "tshirt") as CategoryKey;
              return (
                <article key={design.id} className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02]">
                  <div className="relative aspect-[4/5] bg-gradient-to-b from-ink-800 to-ink-900">
                    <DesignPreview
                      category={category}
                      colorHex={doc?.garmentColor ?? design.product.primaryColor}
                      design={doc}
                      printFiles={printFiles}
                      className="h-full w-full"
                    />
                    <span className={`badge absolute left-3 top-3 backdrop-blur ${statusStyles[design.status] ?? statusStyles.DRAFT}`}>
                      {design.status === "ORDERED" ? "Pedido" : design.status === "ARCHIVED" ? "Archivado" : "Borrador"}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full border border-white/10 bg-ink-950/70 px-2 py-0.5 text-[9px] text-zinc-400 backdrop-blur">{Object.keys(printFiles).length} archivos</span>
                  </div>
                  <div className="p-4">
                    <h2 className="truncate text-xs font-semibold text-white" title={design.name}>{design.name}</h2>
                    <p className="mt-1 truncate text-[10px] text-zinc-500">{design.product.name}</p>
                    <p className="mt-1 flex items-center gap-1 truncate text-[9px] text-zinc-600">
                      <UserRound className="h-3 w-3" /> {design.user?.email ?? "Cliente invitado"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {Object.entries(printFiles).map(([view, url]) => (
                        <a key={view} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-1 text-[9px] text-zinc-300 transition hover:border-volt/40 hover:text-volt">
                          <Download className="h-2.5 w-2.5" /> {view === "front" ? "Front" : view === "back" ? "Back" : "Manga"}
                        </a>
                      ))}
                      {Object.keys(printFiles).length === 0 && <span className="text-[9px] text-zinc-600">Sin PNG de producción</span>}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[9px] text-zinc-600">
                      <span>{formatDate(design.updatedAt)}</span>
                      <ReuseDesignLink productId={design.productId} design={doc} className="text-zinc-400 transition hover:text-volt">Abrir editor</ReuseDesignLink>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <p className="mt-4 text-[10px] text-zinc-600">Mostrando {designs.length} diseños · máximo 60. Usa la búsqueda para localizar un diseño concreto.</p>
      </section>
    </div>
  );
}
