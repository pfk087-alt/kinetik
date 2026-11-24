import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { garmentUrl } from "@/lib/garments";
import { formatMoney } from "@/lib/pricing";
import { CATEGORIES, type CategoryKey } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  category: CategoryKey;
  badge?: string | null;
  primaryColor: string;
  colors: Array<{ name: string; hex: string }>;
  priceCents: number;
  compareAtCents?: number | null;
  customizable: boolean;
  currency?: string;
}

export function ProductCard({ product, index = 0 }: { product: ProductCardData; index?: number }) {
  const category = CATEGORIES.find((c) => c.key === product.category);
  const primaryColor = product.colors[0]?.hex ?? product.primaryColor;
  const currency = product.currency ?? "EUR";
  return (
    <article className="group relative">
      <Link
        href={`/product/${product.slug}`}
        className="block overflow-hidden rounded-[26px] border border-white/[0.07] bg-gradient-to-b from-ink-800 to-ink-900 transition duration-300 hover:border-white/15"
      >
        <div className="relative aspect-[4/5] overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(255,255,255,0.07),transparent_65%)]" />
          <img
            src={garmentUrl(product.category, primaryColor, "front")}
            alt={product.name}
            loading={index < 4 ? "eager" : "lazy"}
            className="absolute inset-0 m-auto h-[88%] w-[88%] object-contain transition-transform duration-700 ease-out group-hover:scale-[1.06] group-hover:-rotate-1"
            draggable={false}
          />
          <img
            src={garmentUrl(product.category, primaryColor, "back")}
            alt=""
            aria-hidden
            loading="lazy"
            className="absolute inset-0 m-auto h-[88%] w-[88%] object-contain opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            draggable={false}
          />
          <div className="absolute left-4 top-4 flex flex-col gap-2">
            {product.badge && (
              <span className="badge border-volt/30 bg-volt/10 text-volt backdrop-blur">{product.badge}</span>
            )}
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <span className="badge border-flame/30 bg-flame/10 text-flame">Oferta</span>
            )}
          </div>
          <span className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-ink-950/50 text-white/70 backdrop-blur transition group-hover:border-volt/40 group-hover:text-volt">
            <ArrowUpRight className="h-4 w-4" />
          </span>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-ink-950/90 via-ink-950/30 to-transparent p-4 pt-12">
            <div className="flex -space-x-1.5">
              {product.colors.slice(0, 4).map((color) => (
                <span
                  key={color.hex + color.name}
                  title={color.name}
                  className="h-5 w-5 rounded-full border-2 border-ink-900 shadow"
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>
            <span className="rounded-full border border-white/10 bg-ink-950/60 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-zinc-400 backdrop-blur">
              {category?.short ?? "Deporte"}
            </span>
          </div>
        </div>
        <div className="flex items-start justify-between gap-3 p-4 pt-4">
          <div className="min-w-0">
            <h3 className="truncate font-display text-[15px] font-semibold tracking-tight text-white">{product.name}</h3>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-zinc-500">
              <Sparkles className="h-3 w-3 text-volt/70" /> Personalizable
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm font-semibold text-white">{formatMoney(product.priceCents, currency)}</div>
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <div className="text-[11px] text-zinc-600 line-through">{formatMoney(product.compareAtCents, currency)}</div>
            )}
          </div>
        </div>
      </Link>
      <Link
        href={`/design/${product.id}`}
        className={cn(
          "absolute bottom-[74px] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-volt px-4 py-2 text-[11px] font-bold text-ink-950 opacity-0 shadow-glow transition-all duration-300",
          "group-hover:opacity-100",
          !product.customizable && "hidden",
        )}
      >
        Personalizar ahora
      </Link>
    </article>
  );
}
