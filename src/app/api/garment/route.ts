import { CATEGORY_KEYS, ALL_VIEWS, type CategoryKey, type GarmentView } from "@/lib/constants";
import { garmentSvg, normalizeHex } from "@/lib/garments";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const categoryParam = searchParams.get("category") || "tshirt";
  const color = normalizeHex(searchParams.get("color"));
  const viewParam = searchParams.get("view") || "front";
  const category = (CATEGORY_KEYS.includes(categoryParam as CategoryKey) ? categoryParam : "tshirt") as CategoryKey;
  const view = (ALL_VIEWS.includes(viewParam as GarmentView) ? viewParam : "front") as GarmentView;
  const svg = garmentSvg(category, color, view);

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
