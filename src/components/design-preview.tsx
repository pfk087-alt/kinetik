"use client";

import { useMemo } from "react";
import { PRINT_AREAS, garmentUrl, normalizeHex } from "@/lib/garments";
import type { CategoryKey, GarmentView } from "@/lib/constants";
import type { DesignDocument } from "@/lib/design";
import { cn } from "@/lib/utils";

interface DesignPreviewProps {
  category: CategoryKey;
  colorHex: string;
  design?: DesignDocument | null;
  printFiles?: Partial<Record<GarmentView, string>> | null;
  view?: GarmentView;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}

export function DesignPreview({
  category,
  colorHex,
  design,
  printFiles,
  view,
  className,
  imageClassName,
  priority,
}: DesignPreviewProps) {
  const normalizedColor = normalizeHex(colorHex);
  const availableViews = useMemo(() => {
    const withPrint = (Object.keys(printFiles ?? {}) as GarmentView[]).filter((key) => Boolean(printFiles?.[key]));
    if (withPrint.length) return withPrint;
    if (design) {
      const withLayers = (Object.keys(design.views) as GarmentView[]).filter(
        (key) => design.views[key]?.layers?.length,
      );
      if (withLayers.length) return withLayers;
    }
    return [] as GarmentView[];
  }, [design, printFiles]);

  const activeView: GarmentView = view ?? (availableViews.includes("front") ? "front" : availableViews[0] ?? "front");
  const area = PRINT_AREAS[category]?.[activeView];
  const printUrl = printFiles?.[activeView];
  const hasLayers = Boolean(design?.views?.[activeView]?.layers?.length);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <img
        src={garmentUrl(category, normalizedColor, activeView)}
        alt="Prenda KINETIK personalizada"
        className={cn("absolute inset-0 h-full w-full object-contain", imageClassName)}
        loading={priority ? "eager" : "lazy"}
        draggable={false}
      />
      {area && printUrl && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${area.left}%`,
            top: `${area.top}%`,
            width: `${area.width}%`,
            aspectRatio: "440 / 560",
          }}
        >
          <img src={printUrl} alt="Diseño impreso" className="h-full w-full object-contain" draggable={false} />
        </div>
      )}
      {area && !printUrl && hasLayers && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${area.left}%`,
            top: `${area.top}%`,
            width: `${area.width}%`,
            aspectRatio: "440 / 560",
          }}
        >
          <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[8px] uppercase tracking-[0.2em] text-white/45">
            Diseño guardado
          </span>
        </div>
      )}
    </div>
  );
}
