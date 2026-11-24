"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Archive, Edit3, ExternalLink, Plus, Search, Star, Trash2 } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { formatMoney, formatPercent } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  basePriceCents: number;
  costCents: number;
  primaryColor: string;
  active: boolean;
  featured: boolean;
  badge: string | null;
  updatedAt: string;
  orderItems: number;
  designs: number;
}

export function AdminProductsTable({ products }: { products: AdminProductRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter((product) => {
      if (category !== "all" && product.category !== category) return false;
      if (status === "active" && !product.active) return false;
      if (status === "inactive" && product.active) return false;
      if (status === "featured" && !product.featured) return false;
      if (!term) return true;
      return `${product.name} ${product.slug} ${product.badge ?? ""}`.toLowerCase().includes(term);
    });
  }, [products, query, category, status]);

  async function removeProduct(product: AdminProductRow) {
    const message =
      product.orderItems > 0
        ? `«${product.name}» tiene pedidos asociados. Se archivará (dejará de mostrarse en la tienda) para conservar el historial. ¿Continuar?`
        : `¿Eliminar definitivamente «${product.name}»? Esta acción no se puede deshacer.`;
    if (!window.confirm(message)) return;
    setBusyId(product.id);
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo eliminar el producto.");
      toast.success(data.message || "Producto eliminado.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error inesperado.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar producto o slug…"
              className="input py-2.5 pl-9 text-xs"
            />
          </div>
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="select py-2.5 text-xs sm:max-w-[180px]">
            <option value="all">Todas las categorías</option>
            {CATEGORIES.map((item) => <option key={item.key} value={item.key}>{item.short}</option>)}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="select py-2.5 text-xs sm:max-w-[160px]">
            <option value="all">Todos los estados</option>
            <option value="active">Activos</option>
            <option value="inactive">Archivados</option>
            <option value="featured">Destacados</option>
          </select>
        </div>
        <Link href="/admin/products/new" className="btn-primary btn-sm shrink-0"><Plus className="h-3.5 w-3.5" /> Nuevo producto</Link>
      </div>

      <div className="table-wrap">
        <table className="admin-table min-w-[980px]">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Coste</th>
              <th>Margen</th>
              <th>Uso</th>
              <th>Estado</th>
              <th className="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="py-10 text-center text-xs text-zinc-500">No hay productos que coincidan con los filtros.</td></tr>
            )}
            {filtered.map((product) => {
              const margin = product.basePriceCents > 0 ? ((product.basePriceCents - product.costCents) / product.basePriceCents) * 100 : 0;
              return (
                <tr key={product.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="h-9 w-9 shrink-0 rounded-lg border border-white/10" style={{ background: product.primaryColor }} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Link href={`/admin/products/${product.id}`} className="truncate text-xs font-semibold text-white hover:text-volt">{product.name}</Link>
                          {product.featured && <Star className="h-3 w-3 shrink-0 fill-volt text-volt" />}
                        </div>
                        <div className="mt-0.5 text-[9px] text-zinc-600">/{product.slug} · act. {formatDate(product.updatedAt)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="text-[11px] text-zinc-400">{CATEGORIES.find((item) => item.key === product.category)?.short ?? product.category}</td>
                  <td className="text-xs font-semibold text-white">{formatMoney(product.basePriceCents)}</td>
                  <td className="text-[11px] text-zinc-400">{formatMoney(product.costCents)}</td>
                  <td className={cn("text-[11px] font-medium", margin >= 45 ? "text-volt" : margin >= 25 ? "text-amber-300" : "text-red-300")}>{formatPercent(margin)}</td>
                  <td className="text-[10px] leading-4 text-zinc-500">{product.orderItems} ventas<br />{product.designs} diseños</td>
                  <td>
                    <div className="flex flex-col gap-1">
                      <span className={`badge w-fit ${product.active ? "border-volt/30 bg-volt/10 text-volt" : "border-white/10 bg-white/5 text-zinc-500"}`}>{product.active ? "Activo" : "Archivado"}</span>
                      {product.badge && <span className="text-[9px] text-zinc-600">{product.badge}</span>}
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/product/${product.slug}`} target="_blank" className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white" title="Ver en tienda"><ExternalLink className="h-3.5 w-3.5" /></Link>
                      <Link href={`/admin/products/${product.id}`} className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-white" title="Editar"><Edit3 className="h-3.5 w-3.5" /></Link>
                      <button
                        type="button"
                        onClick={() => removeProduct(product)}
                        disabled={busyId === product.id}
                        className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-40"
                        title={product.orderItems > 0 ? "Archivar" : "Eliminar"}
                      >
                        {product.orderItems > 0 ? <Archive className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-zinc-600">{filtered.length} de {products.length} productos · Los productos con pedidos se archivan en lugar de eliminarse.</p>
    </div>
  );
}
