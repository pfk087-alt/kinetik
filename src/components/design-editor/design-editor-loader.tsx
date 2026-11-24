"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { CategoryKey } from "@/lib/constants";
import type { PricingConfig } from "@/lib/pricing";

const Editor = dynamic(() => import("./design-editor").then((mod) => mod.DesignEditor), {
  ssr: false,
  loading: () => (
    <div className="grid min-h-[70vh] place-items-center">
      <div className="flex flex-col items-center gap-4">
        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-volt/20 bg-volt/[0.06]">
          <Loader2 className="h-6 w-6 animate-spin text-volt" />
        </div>
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Cargando estudio de diseño…</p>
      </div>
    </div>
  ),
});

export function DesignEditorLoader(props: {
  product: {
    id: string;
    slug: string;
    name: string;
    category: CategoryKey;
    basePriceCents: number;
    colors: Array<{ name: string; hex: string }>;
    sizes: string[];
    models: string[];
  };
  pricing: PricingConfig;
  initial: { size: string; colorHex: string; colorName: string; model: string; quantity: number };
}) {
  return <Editor {...props} />;
}
