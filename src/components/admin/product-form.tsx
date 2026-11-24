"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Info, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { CATEGORIES, MODELS, PALETTE, SIZES } from "@/lib/constants";
import { centsToInput, formatMoney, formatPercent, parseMoneyToCents } from "@/lib/pricing";
import { slugify } from "@/lib/utils";
import { cn } from "@/lib/utils";

export interface ProductFormValues {
  id?: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  basePriceCents: number;
  costCents: number;
  compareAtCents: number | null;
  primaryColor: string;
  colors: Array<{ name: string; hex: string }>;
  sizes: string[];
  models: string[];
  features: string[];
  badge: string | null;
  customizable: boolean;
  active: boolean;
  featured: boolean;
  providerKey: string;
  providerProductId: string | null;
  providerVariants: Record<string, string>;
  sortOrder: number;
}

interface FormState {
  name: string;
  slug: string;
  description: string;
  category: string;
  basePrice: string;
  costPrice: string;
  compareAt: string;
  primaryColor: string;
  colors: Array<{ name: string; hex: string }>;
  sizes: string[];
  models: string[];
  features: string;
  badge: string;
  customizable: boolean;
  active: boolean;
  featured: boolean;
  providerKey: string;
  providerProductId: string;
  providerVariants: string;
  sortOrder: string;
}

const DEFAULT_COLORS = [{ name: "Negro", hex: "#0B0F14" }];

function initialState(product?: ProductFormValues): FormState {
  return {
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    category: product?.category ?? "tshirt",
    basePrice: product ? centsToInput(product.basePriceCents) : "29.90",
    costPrice: product ? centsToInput(product.costCents) : "12.00",
    compareAt: product?.compareAtCents ? centsToInput(product.compareAtCents) : "",
    primaryColor: product?.primaryColor ?? "#0B0F14",
    colors: product?.colors?.length ? product.colors : DEFAULT_COLORS,
    sizes: product?.sizes?.length ? product.sizes : ["S", "M", "L", "XL"],
    models: product?.models?.length ? product.models : ["Regular"],
    features: product?.features?.join("\n") ?? "",
    badge: product?.badge ?? "",
    customizable: product?.customizable ?? true,
    active: product?.active ?? true,
    featured: product?.featured ?? false,
    providerKey: product?.providerKey ?? "printful",
    providerProductId: product?.providerProductId ?? "",
    providerVariants: JSON.stringify(product?.providerVariants ?? {}, null, 2),
    sortOrder: String(product?.sortOrder ?? 0),
  };
}

export function ProductForm({
  mode,
  initialProduct,
  marginPercent,
}: {
  mode: "create" | "edit";
  initialProduct?: ProductFormValues;
  marginPercent: number;
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => initialState(initialProduct));
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sizeOptions = Array.from(new Set([...SIZES, ...(initialProduct?.sizes ?? [])]));
  const modelOptions = Array.from(new Set([...MODELS, ...(initialProduct?.models ?? [])]));

  const priceCents = parseMoneyToCents(form.basePrice);
  const costCents = parseMoneyToCents(form.costPrice);
  const profitCents = priceCents - costCents;
  const margin = priceCents > 0 ? (profitCents / priceCents) * 100 : 0;
  const suggestedCents = Math.ceil(costCents * (1 + marginPercent / 100));

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function changeName(value: string) {
    setForm((previous) => ({
      ...previous,
      name: value,
      slug: slugTouched ? previous.slug : slugify(value),
    }));
  }

  function toggleInArray(key: "sizes" | "models", value: string) {
    setForm((previous) => {
      const list = previous[key];
      return {
        ...previous,
        [key]: list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value],
      };
    });
  }

  function updateColor(index: number, patch: Partial<{ name: string; hex: string }>) {
    setForm((previous) => ({
      ...previous,
      colors: previous.colors.map((color, position) => (position === index ? { ...color, ...patch } : color)),
    }));
  }

  function addColor(hex = "#F4F5F2", name = "Nuevo color") {
    setForm((previous) => ({
      ...previous,
      colors: previous.colors.some((color) => color.hex.toLowerCase() === hex.toLowerCase())
        ? previous.colors
        : [...previous.colors, { name, hex }],
    }));
  }

  function removeColor(index: number) {
    setForm((previous) => ({
      ...previous,
      colors: previous.colors.length > 1 ? previous.colors.filter((_, position) => position !== index) : previous.colors,
    }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    let providerVariants: Record<string, string>;
    try {
      const parsed = JSON.parse(form.providerVariants || "{}");
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Debe ser un objeto JSON.");
      providerVariants = Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, String(value)]));
    } catch {
      setError("El mapa de variantes de Printful no es un JSON válido. Ejemplo: {\"Regular|M|Negro\": \"123456\"}.");
      return;
    }

    if (form.sizes.length === 0) { setError("Selecciona al menos una talla."); return; }
    if (form.models.length === 0) { setError("Selecciona al menos un modelo."); return; }
    if (form.colors.length === 0) { setError("Añade al menos un color."); return; }

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        description: form.description,
        category: form.category,
        basePriceCents: priceCents,
        costCents,
        compareAtCents: form.compareAt.trim() ? parseMoneyToCents(form.compareAt) : null,
        primaryColor: form.primaryColor,
        colors: form.colors,
        sizes: form.sizes,
        models: form.models,
        features: form.features.split("\n").map((line) => line.trim()).filter(Boolean),
        badge: form.badge.trim() || null,
        customizable: form.customizable,
        active: form.active,
        featured: form.featured,
        providerKey: form.providerKey,
        providerProductId: form.providerProductId.trim() || null,
        providerVariants,
        sortOrder: Number(form.sortOrder) || 0,
      };

      const response = await fetch(
        mode === "create" ? "/api/admin/products" : `/api/admin/products/${initialProduct?.id}`,
        {
          method: mode === "create" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; product?: { id: string } };
      if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo guardar el producto.");

      toast.success(mode === "create" ? "Producto creado." : "Producto actualizado.");
      router.push(data.product?.id ? `/admin/products/${data.product.id}` : "/admin/products");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Error inesperado.");
      toast.error(submitError instanceof Error ? submitError.message : "Error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Link href="/admin/products" className="inline-flex items-center gap-2 text-xs text-zinc-400 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> Volver a productos
        </Link>
        <div className="flex items-center gap-2">
          <span className={cn("badge", form.active ? "border-volt/25 bg-volt/[0.07] text-volt" : "border-white/10 bg-white/5 text-zinc-500")}>
            {form.active ? "Visible en tienda" : "Archivado"}
          </span>
          {initialProduct?.id && (
            <Link href={`/product/${form.slug}`} target="_blank" className="btn-secondary btn-sm">Ver producto</Link>
          )}
          <button type="submit" disabled={saving} className="btn-primary btn-sm">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {saving ? "Guardando…" : mode === "create" ? "Crear producto" : "Guardar cambios"}
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3 text-xs text-red-300">{error}</div>}

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr] xl:items-start">
        <div className="space-y-5">
          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Información básica</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="name">Nombre</label>
                <input id="name" value={form.name} onChange={(event) => changeName(event.target.value)} className="input" placeholder="Apex Performance Tee" required />
              </div>
              <div>
                <label className="label" htmlFor="slug">Slug (URL)</label>
                <input
                  id="slug"
                  value={form.slug}
                  onChange={(event) => { setSlugTouched(true); update("slug", slugify(event.target.value)); }}
                  className="input font-mono text-xs"
                  placeholder="apex-performance-tee"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="category">Categoría</label>
                <select id="category" value={form.category} onChange={(event) => update("category", event.target.value)} className="select">
                  {CATEGORIES.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="description">Descripción</label>
                <textarea id="description" value={form.description} onChange={(event) => update("description", event.target.value)} className="textarea" rows={5} placeholder="Describe el tejido, el corte y los detalles del producto…" required />
              </div>
              <div>
                <label className="label" htmlFor="badge">Etiqueta / badge</label>
                <input id="badge" value={form.badge} onChange={(event) => update("badge", event.target.value)} className="input" placeholder="Best seller, Nuevo…" maxLength={30} />
              </div>
              <div>
                <label className="label" htmlFor="sortOrder">Orden en catálogo</label>
                <input id="sortOrder" type="number" min={0} max={1000} value={form.sortOrder} onChange={(event) => update("sortOrder", event.target.value)} className="input" />
              </div>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              {[
                { key: "active" as const, label: "Activo en tienda", description: "Visible para clientes" },
                { key: "featured" as const, label: "Destacado", description: "Aparece en portada" },
                { key: "customizable" as const, label: "Personalizable", description: "Permite editor" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => update(item.key, !form[item.key])}
                  className={cn(
                    "flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition",
                    form[item.key] ? "border-volt/30 bg-volt/[0.05]" : "border-white/10 bg-white/[0.02] hover:border-white/20",
                  )}
                >
                  <span>
                    <span className="block text-[11px] font-semibold text-white">{item.label}</span>
                    <span className="mt-0.5 block text-[9px] text-zinc-500">{item.description}</span>
                  </span>
                  <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border", form[item.key] ? "border-volt bg-volt text-ink-950" : "border-white/20")}>
                    {form[item.key] && <Check className="h-3 w-3" />}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Colores disponibles</h2>
            <p className="mt-1 text-[11px] text-zinc-500">El cliente podrá elegir entre estos colores y verlos en la previsualización.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {PALETTE.map((color) => (
                <button
                  key={color.hex}
                  type="button"
                  onClick={() => addColor(color.hex, color.name)}
                  className="h-7 w-7 rounded-full border border-white/20 transition hover:scale-110"
                  style={{ background: color.hex }}
                  title={`Añadir ${color.name}`}
                />
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {form.colors.map((color, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={color.hex}
                    onChange={(event) => updateColor(index, { hex: event.target.value })}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-white/10 bg-transparent p-1"
                    aria-label={`Color ${index + 1}`}
                  />
                  <input
                    value={color.hex}
                    onChange={(event) => updateColor(index, { hex: event.target.value })}
                    className="input max-w-[100px] font-mono text-[11px]"
                    pattern="^#[0-9a-fA-F]{6}$"
                    required
                  />
                  <input
                    value={color.name}
                    onChange={(event) => updateColor(index, { name: event.target.value })}
                    className="input flex-1 text-xs"
                    placeholder="Nombre del color"
                    required
                  />
                  <button type="button" onClick={() => removeColor(index)} disabled={form.colors.length <= 1} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-30" aria-label="Eliminar color">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => addColor()} className="btn-secondary btn-sm mt-3"><Plus className="h-3.5 w-3.5" /> Añadir color</button>
          </section>

          <section className="panel">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Tallas</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {sizeOptions.map((size) => (
                    <button key={size} type="button" onClick={() => toggleInArray("sizes", size)} className={cn("chip", form.sizes.includes(size) && "chip-active")}>{size}</button>
                  ))}
                </div>
                <p className="mt-2 text-[9px] text-zinc-600">Las tallas 2XL y 3XL pueden llevar suplemento configurable en Precios.</p>
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Modelos / cortes</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {modelOptions.map((model) => (
                    <button key={model} type="button" onClick={() => toggleInArray("models", model)} className={cn("chip", form.models.includes(model) && "chip-active")}>{model}</button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Características</h2>
            <p className="mt-1 text-[11px] text-zinc-500">Una característica por línea. Se muestran en la ficha del producto.</p>
            <textarea value={form.features} onChange={(event) => update("features", event.target.value)} className="textarea mt-3" rows={5} placeholder={"Tejido técnico 135 g/m²\nSecado rápido\nCosturas planas"} />
          </section>
        </div>

        <aside className="space-y-5">
          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Precios y margen</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label className="label" htmlFor="basePrice">Precio de venta (EUR)</label>
                <input id="basePrice" value={form.basePrice} onChange={(event) => update("basePrice", event.target.value)} className="input" inputMode="decimal" required />
              </div>
              <div>
                <label className="label" htmlFor="costPrice">Coste de producción (EUR)</label>
                <input id="costPrice" value={form.costPrice} onChange={(event) => update("costPrice", event.target.value)} className="input" inputMode="decimal" required />
              </div>
              <div>
                <label className="label" htmlFor="compareAt">Precio tachado (opcional)</label>
                <input id="compareAt" value={form.compareAt} onChange={(event) => update("compareAt", event.target.value)} className="input" inputMode="decimal" placeholder="35.90" />
              </div>
              <div>
                <label className="label" htmlFor="primaryColor">Color principal del mockup</label>
                <div className="flex gap-2">
                  <input id="primaryColor" type="color" value={form.primaryColor} onChange={(event) => update("primaryColor", event.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent p-1" />
                  <input value={form.primaryColor} onChange={(event) => update("primaryColor", event.target.value)} className="input font-mono text-xs" pattern="^#[0-9a-fA-F]{6}$" required />
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                <span>Margen unitario</span>
                <span className={cn("font-semibold", margin >= 45 ? "text-volt" : margin >= 25 ? "text-amber-300" : "text-red-300")}>{formatPercent(margin)}</span>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-zinc-400"><span>Precio</span><span className="text-white">{formatMoney(priceCents)}</span></div>
                <div className="flex justify-between text-zinc-400"><span>Coste</span><span className="text-white">{formatMoney(costCents)}</span></div>
                <div className="flex justify-between border-t border-white/[0.07] pt-1.5 font-semibold text-white"><span>Beneficio</span><span>{formatMoney(profitCents)}</span></div>
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-[9px] leading-4 text-zinc-600">
                <Info className="mt-0.5 h-3 w-3 shrink-0" /> Con el margen global del {marginPercent}% en modo coste + margen, el precio sugerido sería {formatMoney(suggestedCents)}.
              </p>
            </div>
          </section>

          <section className="panel">
            <h2 className="font-display text-lg font-semibold text-white">Producción</h2>
            <p className="mt-1 text-[11px] leading-5 text-zinc-500">
              Mapea las variantes del proveedor para que los pedidos pagados se envíen automáticamente a Printful.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="label" htmlFor="providerKey">Proveedor</label>
                <select id="providerKey" value={form.providerKey} onChange={(event) => update("providerKey", event.target.value)} className="select">
                  <option value="printful">Printful</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="providerProductId">ID de producto en Printful</label>
                <input id="providerProductId" value={form.providerProductId} onChange={(event) => update("providerProductId", event.target.value)} className="input font-mono text-xs" placeholder="71" />
              </div>
              <div>
                <label className="label" htmlFor="providerVariants">Mapa de variantes (JSON)</label>
                <textarea
                  id="providerVariants"
                  value={form.providerVariants}
                  onChange={(event) => update("providerVariants", event.target.value)}
                  className="textarea font-mono text-[11px]"
                  rows={7}
                  spellCheck={false}
                />
                <p className="mt-2 text-[9px] leading-4 text-zinc-600">
                  Claves admitidas: <code className="text-zinc-400">Modelo|Talla|Color</code>, <code className="text-zinc-400">Color|Talla</code> o <code className="text-zinc-400">Talla</code>.
                  Los valores son los <em>sync_variant_id</em> de Printful. Sin mapeo, el pedido se bloquea con un aviso claro en lugar de enviarse mal.
                </p>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-white/[0.07] pt-4">
        <Link href="/admin/products" className="btn-ghost btn-sm">Cancelar</Link>
        <button type="submit" disabled={saving} className="btn-primary btn-sm">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {saving ? "Guardando…" : mode === "create" ? "Crear producto" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
