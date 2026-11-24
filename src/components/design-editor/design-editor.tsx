"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Konva from "konva";
import { toast } from "sonner";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Bold,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Copy,
  Download,
  ImagePlus,
  Layers as LayersIcon,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  ShoppingBag,
  Sparkles,
  Trash2,
  Type as TypeIcon,
  Upload,
} from "lucide-react";
import { DesignStage } from "./design-stage";
import { useCart } from "@/components/cart-provider";
import { CATEGORIES, VIEW_LABELS, type CategoryKey, type GarmentView } from "@/lib/constants";
import { PRINT_AREAS, VIEWS_BY_CATEGORY, garmentUrl, normalizeHex } from "@/lib/garments";
import {
  STAGE_HEIGHT,
  STAGE_WIDTH,
  countLayers,
  emptyDesignViews,
  normalizeDesignDocument,
  type DesignDocument,
  type DesignLayer,
} from "@/lib/design";
import { formatMoney, isLargeSize, type PricingConfig } from "@/lib/pricing";
import { EDITOR_FONTS, TEXT_COLORS } from "@/lib/editor-constants";
import { cn } from "@/lib/utils";

interface EditorProduct {
  id: string;
  slug: string;
  name: string;
  category: CategoryKey;
  basePriceCents: number;
  colors: Array<{ name: string; hex: string }>;
  sizes: string[];
  models: string[];
}

interface Props {
  product: EditorProduct;
  pricing: PricingConfig;
  initial: { size: string; colorHex: string; colorName: string; model: string; quantity: number };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const EDIT_DRAFT_KEY = "kinetik:edit-draft";

interface EditDraft {
  design: DesignDocument;
  quantity: number;
}

function loadEditDraft(productId: string): EditDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(EDIT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { createdAt?: number; productId?: string; design?: unknown; quantity?: number };
    if (parsed.productId !== productId) return null;
    if (typeof parsed.createdAt !== "number" || Date.now() - parsed.createdAt > 30 * 60 * 1000) {
      window.sessionStorage.removeItem(EDIT_DRAFT_KEY);
      return null;
    }
    const design = normalizeDesignDocument(parsed.design);
    if (!design || design.productId !== productId) return null;
    const quantity = Number(parsed.quantity);
    return { design, quantity: Number.isFinite(quantity) ? Math.max(1, Math.min(100, Math.floor(quantity))) : 1 };
  } catch {
    return null;
  }
}

function newTextLayer(offset = 0): DesignLayer {
  return {
    id: crypto.randomUUID(),
    type: "text",
    x: 70,
    y: 180 + offset,
    width: 300,
    height: 60,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    text: "TU EQUIPO",
    fontFamily: "Space Grotesk Variable",
    fontSize: 42,
    fontStyle: "bold",
    fill: "#FFFFFF",
    letterSpacing: 2,
    align: "center",
  };
}

export function DesignEditor({ product, pricing, initial }: Props) {
  const router = useRouter();
  const { addItem } = useCart();
  const views = VIEWS_BY_CATEGORY[product.category] ?? (["front", "back"] as GarmentView[]);
  const editDraft = useMemo(() => loadEditDraft(product.id), [product.id]);
  const [activeView, setActiveView] = useState<GarmentView>(
    () => views.find((view) => (editDraft?.design.views[view]?.layers.length ?? 0) > 0) ?? "front",
  );
  const [doc, setDoc] = useState<DesignDocument>(() => editDraft?.design ?? ({
    version: 1,
    productId: product.id,
    productSlug: product.slug,
    productName: product.name,
    category: product.category,
    garmentColor: normalizeHex(initial.colorHex),
    garmentColorName: initial.colorName,
    size: initial.size,
    model: initial.model,
    views: emptyDesignViews(),
  }));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stageWidth, setStageWidth] = useState(300);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState<"none" | "saving" | "cart" | "exporting">("none");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(Math.max(1, editDraft?.quantity ?? initial.quantity ?? 1));
  const [exporting, setExporting] = useState(false);
  const [mobileTab, setMobileTab] = useState<"tools" | "preview" | "options">("preview");

  useEffect(() => {
    try {
      window.sessionStorage.removeItem(EDIT_DRAFT_KEY);
    } catch {
      // Sin sessionStorage no hay borrador que limpiar.
    }
  }, []);

  const stageRefs = useRef<Partial<Record<GarmentView, Konva.Stage | null>>>({});
  const boxRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const activeLayers = doc.views[activeView]?.layers ?? [];
  const selectedLayer = activeLayers.find((layer) => layer.id === selectedId) ?? null;
  const category = CATEGORIES.find((c) => c.key === product.category);
  const printArea = PRINT_AREAS[product.category]?.[activeView];
  const totalLayers = countLayers(doc);

  const price = useMemo(() => {
    const sizeUp = isLargeSize(doc.size) ? pricing.sizeUpchargeCents : 0;
    const personalization = pricing.customizationFeeCents;
    const unit = product.basePriceCents + sizeUp + personalization;
    const subtotal = unit * quantity;
    const volume =
      [...pricing.volumeDiscounts]
        .filter((discount) => discount.minQty > 0 && quantity >= discount.minQty)
        .sort((a, b) => b.percent - a.percent)[0] ?? null;
    const discountPercent = volume?.percent ?? 0;
    const discount = Math.round((subtotal * discountPercent) / 100);
    return { sizeUp, personalization, unit, subtotal, discountPercent, discount, total: subtotal - discount };
  }, [doc.size, pricing, product.basePriceCents, quantity]);

  useEffect(() => {
    const element = boxRef.current;
    if (!element) return;
    const update = () => setStageWidth(Math.max(100, Math.floor(element.getBoundingClientRect().width)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [activeView]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (!selectedId) return;
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        removeLayer(selectedId);
      }
      if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        const amount = event.shiftKey ? 10 : 2;
        const dx = event.key === "ArrowLeft" ? -amount : event.key === "ArrowRight" ? amount : 0;
        const dy = event.key === "ArrowUp" ? -amount : event.key === "ArrowDown" ? amount : 0;
        updateLayer(selectedId, { x: (selectedLayer?.x ?? 0) + dx, y: (selectedLayer?.y ?? 0) + dy });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const registerStage = useCallback((view: GarmentView, stage: Konva.Stage | null) => {
    stageRefs.current[view] = stage;
  }, []);

  function setLayerList(updater: (layers: DesignLayer[]) => DesignLayer[]) {
    setDoc((current) => ({
      ...current,
      views: {
        ...current.views,
        [activeView]: { layers: updater(current.views[activeView]?.layers ?? []) },
      },
      updatedAt: new Date().toISOString(),
    }));
    setSavedAt(null);
  }

  function updateLayer(id: string, patch: Partial<DesignLayer>) {
    setLayerList((layers) => layers.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)));
  }

  function removeLayer(id: string) {
    setLayerList((layers) => layers.filter((layer) => layer.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function duplicateLayer(layer: DesignLayer) {
    const copy: DesignLayer = {
      ...layer,
      id: crypto.randomUUID(),
      x: layer.x + 20,
      y: layer.y + 20,
    };
    setLayerList((layers) => [copy, ...layers]);
    setSelectedId(copy.id);
  }

  function addText() {
    const layer = newTextLayer(activeLayers.length * 8);
    setLayerList((layers) => [layer, ...layers]);
    setSelectedId(layer.id);
    setMobileTab("preview");
  }

  function centerLayer(id: string) {
    const layer = activeLayers.find((item) => item.id === id);
    if (!layer) return;
    updateLayer(id, { x: Math.round((STAGE_WIDTH - layer.width) / 2), y: Math.round((STAGE_HEIGHT - (layer.height || 60)) / 2) });
  }

  function reorder(id: string, direction: "up" | "down") {
    setLayerList((layers) => {
      const index = layers.findIndex((layer) => layer.id === id);
      if (index < 0) return layers;
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= layers.length) return layers;
      const next = [...layers];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleUpload(file: File) {
    if (!["image/png", "image/jpeg", "image/svg+xml", "image/webp"].includes(file.type)) {
      toast.error("Formato no admitido", { description: "Usa PNG, JPG, WEBP o SVG." });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("El archivo supera 20 MB");
      return;
    }
    setUploading(true);
    try {
      const dimensions = await new Promise<{ width: number; height: number }>((resolve) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
          resolve({ width: image.naturalWidth || 300, height: image.naturalHeight || 300 });
          URL.revokeObjectURL(url);
        };
        image.onerror = () => {
          resolve({ width: 300, height: 300 });
          URL.revokeObjectURL(url);
        };
        image.src = url;
      });

      const form = new FormData();
      form.append("file", file);
      form.append("scope", "originals");
      const response = await fetch("/api/uploads", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo subir la imagen.");

      const maxWidth = 300;
      let width = Math.min(maxWidth, dimensions.width);
      let height = (dimensions.height / Math.max(1, dimensions.width)) * width;
      if (height > 320) {
        width = (width * 320) / height;
        height = 320;
      }
      const layer: DesignLayer = {
        id: crypto.randomUUID(),
        type: "image",
        x: Math.round((STAGE_WIDTH - width) / 2),
        y: Math.round((STAGE_HEIGHT - height) / 2),
        width: Math.round(width),
        height: Math.round(height),
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        src: data.file.url,
        originalName: file.name,
      };
      setLayerList((layers) => [layer, ...layers]);
      setSelectedId(layer.id);
      setMobileTab("preview");
      toast.success("Imagen añadida", { description: "Original conservado en el almacenamiento seguro." });
    } catch (error) {
      toast.error("No se pudo subir la imagen", { description: error instanceof Error ? error.message : undefined });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function preloadImages() {
    const urls = Object.values(doc.views).flatMap((view) => view.layers.filter((l) => l.type === "image" && l.src).map((l) => l.src as string));
    await Promise.all(
      Array.from(new Set(urls)).map(
        (url) =>
          new Promise<void>((resolve) => {
            const image = new Image();
            image.crossOrigin = "anonymous";
            image.onload = () => resolve();
            image.onerror = () => resolve();
            image.src = url;
          }),
      ),
    );
    await document.fonts?.ready?.catch(() => undefined);
  }

  async function uploadProductionDataUrl(dataUrl: string, view: GarmentView): Promise<string> {
    const blob = await (await fetch(dataUrl)).blob();
    const form = new FormData();
    form.append("file", new File([blob], `produccion-${view}.png`, { type: "image/png" }));
    form.append("scope", "production");
    const response = await fetch("/api/uploads", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo guardar el archivo de producción.");
    return data.file.url as string;
  }

  async function generateProductionFiles(): Promise<Record<string, string>> {
    const files: Record<string, string> = {};
    setExporting(true);
    setBusy("exporting");
    try {
      await preloadImages();
      await sleep(120);
      for (const view of views) {
        const layers = doc.views[view]?.layers ?? [];
        if (!layers.length) continue;
        const stage = stageRefs.current[view];
        if (!stage) continue;
        const dataUrl = stage.toDataURL({
          pixelRatio: 3000 / Math.max(1, stage.width()),
          mimeType: "image/png",
        });
        files[view] = await uploadProductionDataUrl(dataUrl, view);
      }
      return files;
    } finally {
      setExporting(false);
      setBusy("none");
    }
  }

  async function saveDesign(options: { silent?: boolean } = {}) {
    if (totalLayers === 0) {
      toast.error("Añade al menos un elemento al diseño");
      return null;
    }
    setBusy("saving");
    try {
      const printFiles = await generateProductionFiles();
      const designDoc: DesignDocument = { ...doc, printFiles, updatedAt: new Date().toISOString() };
      const response = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          name: `${product.name} · ${doc.garmentColorName ?? ""}`.slice(0, 80),
          design: designDoc,
          printFiles,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo guardar el diseño.");
      setSavedAt(new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }));
      if (!options.silent) toast.success("Diseño guardado", { description: "Archivos de producción generados a 300 DPI." });
      return { designId: data.design.id as string, printFiles, designDoc };
    } catch (error) {
      toast.error("No se pudo guardar", { description: error instanceof Error ? error.message : undefined });
      return null;
    } finally {
      setBusy("none");
    }
  }

  async function handleAddToCart() {
    if (totalLayers === 0) {
      toast.error("Tu diseño está vacío", { description: "Añade un logo o un texto antes de continuar." });
      return;
    }
    setBusy("cart");
    try {
      const printFiles = await generateProductionFiles();
      const designDoc: DesignDocument = { ...doc, printFiles, updatedAt: new Date().toISOString() };
      const saveResponse = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          name: `${product.name} · ${doc.garmentColorName ?? ""}`.slice(0, 80),
          design: designDoc,
          printFiles,
        }),
      });
      const saveData = await saveResponse.json().catch(() => null);
      addItem({
        key: `${product.id}-design-${Date.now()}`,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        imageColor: doc.garmentColor,
        unitPriceCents: price.unit,
        quantity,
        size: doc.size,
        color: doc.garmentColorName ?? "Personalizado",
        colorHex: doc.garmentColor,
        model: doc.model,
        personalized: true,
        design: designDoc,
        designId: saveResponse.ok && saveData?.ok ? saveData.design.id : undefined,
        printFiles,
        fromEditor: true,
      });
      router.push("/cart");
    } catch (error) {
      toast.error("No se pudo añadir al carrito", { description: error instanceof Error ? error.message : undefined });
    } finally {
      setBusy("none");
    }
  }

  async function downloadCurrentView() {
    if (!activeLayers.length) return;
    try {
      await preloadImages();
      setExporting(true);
      await sleep(120);
      const stage = stageRefs.current[activeView];
      if (!stage) return;
      const dataUrl = stage.toDataURL({ pixelRatio: 3000 / Math.max(1, stage.width()), mimeType: "image/png" });
      const link = document.createElement("a");
      link.download = `${product.slug}-${activeView}-300dpi.png`;
      link.href = dataUrl;
      link.click();
      toast.success("PNG de producción descargado");
    } finally {
      setExporting(false);
    }
  }

  const outlined = (hex: string) => {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 150;
  };

  return (
    <div className="min-h-screen bg-ink-950">
      <div className="border-b border-white/[0.07] bg-ink-900/50">
        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex items-center gap-3">
            <Link href={`/product/${product.slug}`} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-zinc-400 transition hover:border-white/30 hover:text-white">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">Estudio de diseño · {category?.short}</div>
              <h1 className="font-display text-lg font-semibold text-white">{product.name}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 text-[10px] text-zinc-500 sm:flex">
              <Sparkles className="h-3 w-3 text-volt" />
              {savedAt ? `Guardado a las ${savedAt}` : totalLayers > 0 ? "Cambios sin guardar" : "Diseño nuevo"}
            </span>
            <button type="button" onClick={() => saveDesign()} disabled={busy !== "none" || totalLayers === 0} className="btn-secondary btn-sm">
              {busy === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Guardar
            </button>
            <button type="button" onClick={handleAddToCart} disabled={busy !== "none"} className="btn-primary btn-sm hidden sm:inline-flex">
              {busy === "cart" || busy === "exporting" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShoppingBag className="h-3.5 w-3.5" />}
              Añadir al carrito
            </button>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-4 py-5 xl:grid-cols-[240px_minmax(0,1fr)_330px]">
        {/* Mobile tabs */}
        <div className="grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-ink-900 p-1 xl:hidden">
          {[
            { key: "tools", label: "Herramientas" },
            { key: "preview", label: "Lienzo" },
            { key: "options", label: "Producto" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMobileTab(tab.key as typeof mobileTab)}
              className={cn("rounded-full py-2 text-xs font-semibold transition", mobileTab === tab.key ? "bg-volt text-ink-950" : "text-zinc-400")}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* LEFT */}
        <aside className={cn("space-y-3", mobileTab !== "tools" && "hidden xl:block")}>
          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Añadir elementos</h2>
              <LayersIcon className="h-4 w-4 text-zinc-600" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={addText} className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-4 text-[11px] font-medium text-zinc-300 transition hover:border-volt/40 hover:text-white">
                <TypeIcon className="h-5 w-5 text-volt" /> Texto
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-4 text-[11px] font-medium text-zinc-300 transition hover:border-volt/40 hover:text-white disabled:opacity-50"
              >
                {uploading ? <Loader2 className="h-5 w-5 animate-spin text-volt" /> : <ImagePlus className="h-5 w-5 text-volt" />}
                {uploading ? "Subiendo…" : "Logo / imagen"}
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) handleUpload(file);
              }}
            />
            <p className="mt-3 text-[10px] leading-4 text-zinc-600">PNG, JPG, WEBP o SVG · máx. 20 MB. Los originales se conservan.</p>
          </div>

          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Capas · {VIEW_LABELS[activeView]}</h2>
              <span className="text-[10px] text-zinc-600">{activeLayers.length}</span>
            </div>
            <div className="mt-3 space-y-1.5">
              {activeLayers.length === 0 && (
                <div className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-[11px] text-zinc-600">
                  Añade un texto o sube una imagen para empezar.
                </div>
              )}
              {activeLayers.map((layer, index) => (
                <div
                  key={layer.id}
                  className={cn(
                    "group flex items-center gap-2 rounded-xl border px-2.5 py-2 transition",
                    selectedId === layer.id ? "border-volt/40 bg-volt/[0.06]" : "border-transparent bg-white/[0.02] hover:border-white/10",
                  )}
                >
                  <button type="button" onClick={() => setSelectedId(layer.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-lg", selectedId === layer.id ? "bg-volt text-ink-950" : "bg-white/[0.05] text-zinc-400")}>
                      {layer.type === "text" ? <TypeIcon className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}
                    </span>
                    <span className="truncate text-[11px] text-zinc-300">
                      {layer.type === "text" ? layer.text || "Texto" : layer.originalName || "Imagen"}
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center">
                    <button type="button" onClick={() => reorder(layer.id, "up")} disabled={index === 0} className="p-1 text-zinc-600 hover:text-white disabled:opacity-30" aria-label="Subir capa">
                      <ChevronUp className="h-3 w-3" />
                    </button>
                    <button type="button" onClick={() => reorder(layer.id, "down")} disabled={index === activeLayers.length - 1} className="p-1 text-zinc-600 hover:text-white disabled:opacity-30" aria-label="Bajar capa">
                      <ChevronDown className="h-3 w-3" />
                    </button>
                    <button type="button" onClick={() => duplicateLayer(layer)} className="p-1 text-zinc-600 hover:text-white" aria-label="Duplicar capa">
                      <Copy className="h-3 w-3" />
                    </button>
                    <button type="button" onClick={() => removeLayer(layer.id)} className="p-1 text-zinc-600 hover:text-red-400" aria-label="Eliminar capa">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-[10px] leading-5 text-zinc-500">
            <p className="font-semibold text-zinc-300">Atajos</p>
            <p className="mt-1">Arrastra para mover · usa los tiradores para escalar y rotar · Supr para eliminar · flechas para ajustar.</p>
          </div>
        </aside>

        {/* CENTER */}
        <section className={cn("min-w-0", mobileTab !== "preview" && "hidden xl:block")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-ink-900 p-1 hide-scrollbar">
              {views.map((view) => {
                const layerCount = doc.views[view]?.layers.length ?? 0;
                return (
                  <button
                    key={view}
                    type="button"
                    onClick={() => {
                      setActiveView(view);
                      setSelectedId(null);
                    }}
                    className={cn(
                      "relative shrink-0 rounded-full px-3.5 py-2 text-[11px] font-semibold transition",
                      activeView === view ? "bg-volt text-ink-950" : "text-zinc-400 hover:text-white",
                    )}
                  >
                    {VIEW_LABELS[view]}
                    {layerCount > 0 && (
                      <span className={cn("ml-1.5 rounded-full px-1 text-[9px]", activeView === view ? "bg-ink-950/15" : "bg-volt/15 text-volt")}>{layerCount}</span>
                    )}
                  </button>
                );
              })}
            </div>
            <span className="hidden items-center gap-1 text-[10px] text-zinc-600 md:flex">
              <Check className="h-3 w-3 text-volt" /> Previsualización en tiempo real
            </span>
          </div>

          <div className="relative mt-3 overflow-hidden rounded-[28px] border border-white/[0.08] bg-gradient-to-b from-ink-800/80 to-ink-950">
            <div className="absolute inset-0 grid-lines opacity-25" />
            <div className="relative mx-auto w-full max-w-[520px] px-4 py-5">
              <div className="relative aspect-[4/5] w-full">
                <img
                  src={garmentUrl(product.category, doc.garmentColor, activeView)}
                  alt={`${product.name} ${VIEW_LABELS[activeView]}`}
                  className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.55)]"
                  draggable={false}
                />
                {printArea && (
                  <div
                    className="absolute border border-dashed border-volt/50"
                    style={{
                      left: `${printArea.left}%`,
                      top: `${printArea.top}%`,
                      width: `${printArea.width}%`,
                      aspectRatio: "440 / 560",
                    }}
                  >
                    <span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-volt px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-[0.12em] text-ink-950">
                      Área de impresión
                    </span>
                    <div ref={boxRef} className="absolute inset-0">
                      {views.map((view) => (
                        <DesignStage
                          key={view}
                          view={view}
                          layers={doc.views[view]?.layers ?? []}
                          displayWidth={stageWidth}
                          selectedId={selectedId}
                          interactive={activeView === view && !exporting}
                          visible={activeView === view}
                          onSelect={setSelectedId}
                          onChange={(id, patch) => updateLayer(id, patch)}
                          onRegister={registerStage}
                        />
                      ))}
                      {activeLayers.length === 0 && (
                        <div className="pointer-events-none absolute inset-0 grid place-items-center">
                          <div className="rounded-2xl border border-white/10 bg-ink-950/55 px-4 py-3 text-center backdrop-blur-sm">
                            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">Tu diseño aquí</div>
                            <div className="mt-1 text-[9px] text-white/50">Sube un logo o añade texto</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3">
              <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                <span className="h-1.5 w-1.5 rounded-full bg-volt" />
                {totalLayers} {totalLayers === 1 ? "elemento" : "elementos"} · {views.filter((v) => (doc.views[v]?.layers.length ?? 0) > 0).length} vistas con diseño
              </div>
              <button type="button" onClick={downloadCurrentView} disabled={activeLayers.length === 0 || busy !== "none"} className="inline-flex items-center gap-1.5 text-[10px] font-medium text-zinc-400 transition hover:text-volt disabled:opacity-40">
                <Download className="h-3 w-3" /> PNG producción 300 DPI
              </button>
            </div>
            {exporting && (
              <div className="absolute inset-0 z-20 grid place-items-center bg-ink-950/60 backdrop-blur-sm">
                <div className="flex items-center gap-3 rounded-full border border-volt/30 bg-ink-900 px-5 py-3 text-xs text-white">
                  <Loader2 className="h-4 w-4 animate-spin text-volt" /> Generando archivos de producción…
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {views.map((view) => (
              <button
                key={view}
                type="button"
                onClick={() => {
                  setActiveView(view);
                  setSelectedId(null);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-xl border p-2 text-left transition",
                  activeView === view ? "border-volt/40 bg-volt/[0.05]" : "border-white/[0.07] bg-white/[0.02] hover:border-white/15",
                )}
              >
                <img
                  src={garmentUrl(product.category, doc.garmentColor, view)}
                  alt=""
                  className="h-10 w-10 object-contain"
                  loading="lazy"
                />
                <div>
                  <div className="text-[10px] font-semibold text-white">{VIEW_LABELS[view]}</div>
                  <div className="text-[9px] text-zinc-600">{doc.views[view]?.layers.length ?? 0} elem.</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* RIGHT */}
        <aside className={cn("space-y-3", mobileTab !== "options" && "hidden xl:block")}>
          <div className="panel p-4">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Prenda</h2>
            <div className="mt-4">
              <span className="label">Color · {doc.garmentColorName}</span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((option) => (
                  <button
                    key={option.name}
                    type="button"
                    onClick={() => {
                      setDoc((current) => ({ ...current, garmentColor: normalizeHex(option.hex), garmentColorName: option.name }));
                      setSavedAt(null);
                    }}
                    title={option.name}
                    aria-label={`Color ${option.name}`}
                    className={cn(
                      "relative grid h-8 w-8 place-items-center rounded-full border-2 transition",
                      doc.garmentColor === normalizeHex(option.hex) ? "border-volt" : "border-white/15 hover:border-white/40",
                    )}
                  >
                    <span className="h-5 w-5 rounded-full border border-black/20" style={{ backgroundColor: option.hex }} />
                    {doc.garmentColor === normalizeHex(option.hex) && <Check className={cn("absolute h-3 w-3", outlined(option.hex) ? "text-ink-950" : "text-white")} />}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <span className="label">Talla</span>
                <select
                  value={doc.size}
                  onChange={(event) => {
                    setDoc((current) => ({ ...current, size: event.target.value }));
                    setSavedAt(null);
                  }}
                  className="select py-2.5"
                >
                  {product.sizes.map((size) => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
              </div>
              <div>
                <span className="label">Modelo</span>
                <select
                  value={doc.model}
                  onChange={(event) => {
                    setDoc((current) => ({ ...current, model: event.target.value }));
                    setSavedAt(null);
                  }}
                  className="select py-2.5"
                >
                  {product.models.map((model) => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <div>
                <span className="label">Cantidad</span>
                <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03]">
                  <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-9 w-9 place-items-center text-zinc-400 hover:text-white" aria-label="Reducir">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold text-white">{quantity}</span>
                  <button type="button" onClick={() => setQuantity((q) => Math.min(100, q + 1))} className="grid h-9 w-9 place-items-center text-zinc-400 hover:text-white" aria-label="Aumentar">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {price.discountPercent > 0 && (
                <span className="rounded-full bg-volt/10 px-2.5 py-1 text-[9px] font-semibold text-volt">
                  -{price.discountPercent} % por volumen
                </span>
              )}
            </div>
            <div className="mt-5 space-y-1.5 border-t border-white/[0.08] pt-4 text-[11px]">
              <div className="flex justify-between text-zinc-500"><span>Prenda base</span><span>{formatMoney(product.basePriceCents)}</span></div>
              <div className="flex justify-between text-zinc-500"><span>Personalización</span><span>+{formatMoney(price.personalization)}</span></div>
              {price.sizeUp > 0 && <div className="flex justify-between text-zinc-500"><span>Suplemento talla</span><span>+{formatMoney(price.sizeUp)}</span></div>}
              <div className="flex justify-between text-zinc-500"><span>Unidades</span><span>×{quantity}</span></div>
              {price.discount > 0 && (
                <div className="flex justify-between text-volt">
                  <span>Descuento volumen ({price.discountPercent} %)</span>
                  <span>-{formatMoney(price.discount)}</span>
                </div>
              )}
              <div className="mt-2 flex items-end justify-between border-t border-white/[0.08] pt-3">
                <span className="text-xs font-semibold text-white">Total</span>
                <span className="display text-xl font-semibold text-white">{formatMoney(price.total)}</span>
              </div>
              <p className="text-[9px] text-zinc-600">IVA y envío calculados en el checkout. Descuento por volumen automático desde 5 uds.</p>
            </div>

            <button type="button" onClick={handleAddToCart} disabled={busy !== "none"} className="btn-primary mt-4 w-full py-3.5">
              {busy === "cart" || busy === "exporting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
              Añadir al carrito
            </button>
          </div>

          {selectedLayer ? (
            <div className="panel p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Propiedades</h2>
                <button type="button" onClick={() => setSelectedId(null)} className="text-[10px] text-zinc-500 hover:text-white">Cerrar</button>
              </div>

              {selectedLayer.type === "text" ? (
                <div className="mt-3 space-y-3">
                  <div>
                    <span className="label">Texto</span>
                    <textarea
                      value={selectedLayer.text ?? ""}
                      onChange={(event) => updateLayer(selectedLayer.id, { text: event.target.value.slice(0, 400) })}
                      className="textarea min-h-[70px] py-2 text-xs"
                      maxLength={400}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="label">Fuente</span>
                      <select
                        value={selectedLayer.fontFamily}
                        onChange={(event) => updateLayer(selectedLayer.id, { fontFamily: event.target.value })}
                        className="select py-2 text-xs"
                      >
                        {EDITOR_FONTS.map((font) => (
                          <option key={font.value} value={font.value}>{font.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="label">Tamaño</span>
                      <input
                        type="number"
                        min={8}
                        max={140}
                        value={selectedLayer.fontSize ?? 36}
                        onChange={(event) => updateLayer(selectedLayer.id, { fontSize: Number(event.target.value) || 8 })}
                        className="input py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => updateLayer(selectedLayer.id, { fontStyle: selectedLayer.fontStyle === "bold" ? "normal" : "bold" })}
                        className={cn("grid h-8 w-8 place-items-center rounded-lg border", selectedLayer.fontStyle === "bold" ? "border-volt bg-volt/10 text-volt" : "border-white/10 text-zinc-400")}
                        aria-label="Negrita"
                      >
                        <Bold className="h-3.5 w-3.5" />
                      </button>
                      {[
                        { value: "left" as const, icon: AlignLeft },
                        { value: "center" as const, icon: AlignCenter },
                        { value: "right" as const, icon: AlignRight },
                      ].map((align) => (
                        <button
                          key={align.value}
                          type="button"
                          onClick={() => updateLayer(selectedLayer.id, { align: align.value })}
                          className={cn("grid h-8 w-8 place-items-center rounded-lg border", (selectedLayer.align ?? "center") === align.value ? "border-volt bg-volt/10 text-volt" : "border-white/10 text-zinc-400")}
                          aria-label={`Alinear ${align.value}`}
                        >
                          <align.icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                    <input
                      type="color"
                      value={selectedLayer.fill ?? "#ffffff"}
                      onChange={(event) => updateLayer(selectedLayer.id, { fill: event.target.value.toUpperCase() })}
                      className="h-8 w-10 cursor-pointer rounded-lg border border-white/10 bg-transparent"
                      aria-label="Color del texto"
                    />
                  </div>
                  <div>
                    <span className="label">Colores rápidos</span>
                    <div className="flex flex-wrap gap-1.5">
                      {TEXT_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => updateLayer(selectedLayer.id, { fill: color })}
                          className={cn("h-6 w-6 rounded-full border-2", selectedLayer.fill === color ? "border-volt" : "border-white/20")}
                          style={{ backgroundColor: color }}
                          aria-label={`Color ${color}`}
                        />
                      ))}
                    </div>
                  </div>
                  <RangeControl
                    label="Espaciado"
                    value={selectedLayer.letterSpacing ?? 0}
                    min={-5}
                    max={30}
                    step={1}
                    onChange={(value) => updateLayer(selectedLayer.id, { letterSpacing: value })}
                  />
                </div>
              ) : (
                <div className="mt-3">
                  <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2">
                    <img src={selectedLayer.src} alt="" className="h-10 w-10 rounded-lg object-contain" />
                    <div className="min-w-0">
                      <div className="truncate text-[11px] text-zinc-300">{selectedLayer.originalName || "Imagen"}</div>
                      <div className="text-[9px] text-zinc-600">{Math.round(selectedLayer.width)} × {Math.round(selectedLayer.height)} px lógicos</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-3 border-t border-white/[0.07] pt-4">
                <RangeControl
                  label="Rotación"
                  value={selectedLayer.rotation}
                  min={-180}
                  max={180}
                  step={1}
                  suffix="°"
                  onChange={(value) => updateLayer(selectedLayer.id, { rotation: value })}
                />
                <RangeControl
                  label="Opacidad"
                  value={Math.round(selectedLayer.opacity * 100)}
                  min={10}
                  max={100}
                  step={1}
                  suffix="%"
                  onChange={(value) => updateLayer(selectedLayer.id, { opacity: value / 100 })}
                />
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => centerLayer(selectedLayer.id)} className="btn-secondary btn-sm">Centrar</button>
                  <button type="button" onClick={() => duplicateLayer(selectedLayer)} className="btn-secondary btn-sm"><Copy className="h-3 w-3" /> Duplicar</button>
                  <button type="button" onClick={() => removeLayer(selectedLayer.id)} className="btn-secondary btn-sm text-red-300"><Trash2 className="h-3 w-3" /> Eliminar</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-[10px] leading-5 text-zinc-500">
              <p className="font-semibold text-zinc-300">Consejo de impresión</p>
              <p className="mt-1">Para mejores resultados usa logos PNG con fondo transparente y al menos 1500 px de ancho. El SVG se mantiene vectorial en el original; la producción se rasteriza a 300 DPI.</p>
              <button type="button" onClick={downloadCurrentView} disabled={activeLayers.length === 0} className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-volt disabled:opacity-40">
                <Download className="h-3 w-3" /> Descargar vista actual
              </button>
            </div>
          )}

          <button type="button" onClick={() => saveDesign()} disabled={busy !== "none" || totalLayers === 0} className="btn-secondary w-full">
            {busy === "saving" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar diseño
          </button>
          <button type="button" onClick={handleAddToCart} disabled={busy !== "none"} className="btn-primary w-full xl:hidden">
            <ShoppingBag className="h-4 w-4" /> Añadir al carrito · {formatMoney(price.total)}
          </button>
        </aside>
      </div>

      {/* MOBILE STICKY CTA */}
      <div className="sticky bottom-0 z-30 border-t border-white/10 bg-ink-950/95 px-4 py-3 backdrop-blur xl:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[9px] uppercase tracking-[0.14em] text-zinc-500">Total · {quantity} ud.</div>
            <div className="text-sm font-semibold text-white">{formatMoney(price.total)}</div>
          </div>
          <button type="button" onClick={handleAddToCart} disabled={busy !== "none"} className="btn-primary flex-1 py-3">
            {busy === "cart" || busy === "exporting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
            Añadir al carrito
          </button>
        </div>
      </div>
    </div>
  );
}

function RangeControl({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">{label}</span>
        <span className="text-[10px] text-zinc-400">{value}{suffix}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-volt"
      />
    </div>
  );
}

