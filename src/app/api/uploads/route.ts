import type { NextRequest } from "next/server";
import { storeUpload } from "@/lib/storage";
import { jsonError, jsonOk, getClientIp } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const limit = rateLimit(`upload:${getClientIp(request)}`, 40, 60_000);
  if (!limit.ok) return jsonError("Demasiadas subidas. Espera un momento.", 429);

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return jsonError("Formato de petición no válido.", 415);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("No se pudo leer el archivo.", 400);
  }

  const file = form.get("file");
  const scopeRaw = String(form.get("scope") || "originals");
  const scope = scopeRaw === "production" ? "production" : scopeRaw === "misc" ? "misc" : "originals";
  if (!(file instanceof File)) return jsonError("Selecciona un archivo de imagen.", 400);

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storeUpload(buffer, file.type, file.name, scope);
    return jsonOk({ file: stored });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "No se pudo guardar el archivo.", 422);
  }
}
