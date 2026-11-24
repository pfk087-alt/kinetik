import { getPricingConfig } from "@/lib/settings";
import { jsonOk } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const pricing = await getPricingConfig();
  return jsonOk({ pricing });
}
