import type { NextRequest } from "next/server";
import { requireAdminApi, jsonError, jsonOk, readJson } from "@/lib/api";
import { saveFulfillmentSettings, savePricingConfig, type FulfillmentSettings } from "@/lib/settings";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const body = (await readJson(request)) as { pricing?: unknown; fulfillment?: Partial<FulfillmentSettings> } | null;
  if (!body || (!body.pricing && !body.fulfillment)) return jsonError("No hay cambios que guardar.", 422);

  if (body.pricing) {
    const pricing = await savePricingConfig(body.pricing);
    if (body.fulfillment) await saveFulfillmentSettings(body.fulfillment);
    return jsonOk({ pricing });
  }

  const fulfillment = await saveFulfillmentSettings(body.fulfillment ?? {});
  return jsonOk({ fulfillment });
}
