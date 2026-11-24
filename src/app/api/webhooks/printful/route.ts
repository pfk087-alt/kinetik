import type { NextRequest } from "next/server";
import { processPrintfulWebhook, verifyPrintfulSignature } from "@/lib/fulfillment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("x-pf-webhook-signature") ||
    request.headers.get("x-printful-signature") ||
    request.headers.get("x-webhook-signature");

  if (!verifyPrintfulSignature(rawBody, signature, new URL(request.url).searchParams.get("secret"))) {
    return Response.json({ error: "Firma de webhook inválida." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "JSON no válido." }, { status: 400 });
  }

  try {
    const result = await processPrintfulWebhook(rawBody, payload as Parameters<typeof processPrintfulWebhook>[1]);
    return Response.json({ received: true, ...result });
  } catch (error) {
    console.error("Error procesando webhook Printful:", error);
    return Response.json({ error: "Error procesando el evento." }, { status: 500 });
  }
}
