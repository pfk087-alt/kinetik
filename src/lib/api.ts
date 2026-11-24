import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionWithUser, type SessionUser } from "./auth";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, ...(data as object) }, { status });
}

export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "local";
}

export async function requireAdminApi(): Promise<{ session: SessionUser } | { response: NextResponse }> {
  const session = await getSessionWithUser();
  if (!session) return { response: jsonError("Debes iniciar sesión.", 401) };
  if (session.role !== "ADMIN") return { response: jsonError("No tienes permisos de administrador.", 403) };
  return { session };
}

export async function requireUserApi(): Promise<{ session: SessionUser } | { response: NextResponse }> {
  const session = await getSessionWithUser();
  if (!session) return { response: jsonError("Debes iniciar sesión.", 401) };
  return { session };
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
