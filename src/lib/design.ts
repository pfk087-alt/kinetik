import type { CategoryKey, GarmentView } from "./constants";

export type DesignLayerType = "text" | "image";

export interface DesignLayer {
  id: string;
  type: DesignLayerType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  /** image layers */
  src?: string;
  originalName?: string;
  /** text layers */
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontStyle?: string;
  fill?: string;
  letterSpacing?: number;
  align?: "left" | "center" | "right";
}

export interface DesignViewData {
  layers: DesignLayer[];
}

export interface DesignDocument {
  version: 1;
  productId: string;
  productSlug?: string;
  productName?: string;
  category: CategoryKey;
  garmentColor: string;
  garmentColorName?: string;
  size: string;
  model: string;
  views: Record<GarmentView, DesignViewData>;
  printFiles?: Partial<Record<GarmentView, string>>;
  updatedAt?: string;
}

export const STAGE_WIDTH = 440;
export const STAGE_HEIGHT = 560;

export function emptyDesignViews(): Record<GarmentView, DesignViewData> {
  return {
    front: { layers: [] },
    back: { layers: [] },
    leftSleeve: { layers: [] },
    rightSleeve: { layers: [] },
  };
}

export function normalizeDesignDocument(input: unknown): DesignDocument | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<DesignDocument>;
  if (!raw.productId || !raw.category) return null;
  const views = emptyDesignViews();
  const sourceViews = (raw.views ?? {}) as Partial<Record<GarmentView, DesignViewData>>;
  for (const key of Object.keys(views) as GarmentView[]) {
    const value = sourceViews[key];
    if (value && Array.isArray(value.layers)) {
      views[key] = {
        layers: value.layers
          .filter((layer) => layer && (layer.type === "text" || layer.type === "image"))
          .slice(0, 60)
          .map((layer) => ({
            id: String(layer.id ?? crypto.randomUUID()),
            type: layer.type,
            x: Number(layer.x) || 0,
            y: Number(layer.y) || 0,
            width: Number(layer.width) || 100,
            height: Number(layer.height) || 100,
            rotation: Number(layer.rotation) || 0,
            scaleX: Number(layer.scaleX) || 1,
            scaleY: Number(layer.scaleY) || 1,
            opacity: typeof layer.opacity === "number" ? layer.opacity : 1,
            src: typeof layer.src === "string" ? layer.src : undefined,
            originalName: typeof layer.originalName === "string" ? layer.originalName : undefined,
            text: typeof layer.text === "string" ? layer.text.slice(0, 400) : undefined,
            fontFamily: typeof layer.fontFamily === "string" ? layer.fontFamily : undefined,
            fontSize: Number(layer.fontSize) || 36,
            fontStyle: typeof layer.fontStyle === "string" ? layer.fontStyle : "normal",
            fill: typeof layer.fill === "string" ? layer.fill : "#ffffff",
            letterSpacing: Number(layer.letterSpacing) || 0,
            align: layer.align === "center" || layer.align === "right" ? layer.align : "left",
          })),
      };
    }
  }
  return {
    version: 1,
    productId: String(raw.productId),
    productSlug: raw.productSlug ? String(raw.productSlug) : undefined,
    productName: raw.productName ? String(raw.productName) : undefined,
    category: raw.category as CategoryKey,
    garmentColor: String(raw.garmentColor ?? "#0B0F14"),
    garmentColorName: raw.garmentColorName ? String(raw.garmentColorName) : undefined,
    size: String(raw.size ?? "M"),
    model: String(raw.model ?? "Regular"),
    views,
    printFiles: raw.printFiles,
    updatedAt: new Date().toISOString(),
  };
}

export function countLayers(design: DesignDocument): number {
  return Object.values(design.views).reduce((sum, view) => sum + view.layers.length, 0);
}

export function hasDesign(design?: DesignDocument | null): boolean {
  return !!design && countLayers(design) > 0;
}

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  category: CategoryKey;
  imageColor: string;
  unitPriceCents: number;
  quantity: number;
  size: string;
  color: string;
  colorHex: string;
  model: string;
  personalized: boolean;
  design?: DesignDocument | null;
  designId?: string;
  printFiles?: Partial<Record<GarmentView, string>>;
  previewUrl?: string;
  /** Set when the item was configured in the editor */
  fromEditor?: boolean;
}
