import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, type SessionUser } from "@/lib/auth";
import { registerSchema, zodMessage } from "@/lib/validation";
import { jsonError, jsonOk, getClientIp, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const limit = rateLimit(`register:${getClientIp(request)}`, 8, 10 * 60 * 1000);
  if (!limit.ok) return jsonError("Demasiados intentos. Inténtalo más tarde.", 429);

  const body = await readJson(request);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return jsonError(zodMessage(parsed.error), 422);

  const { name, email, password } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return jsonError("Ya existe una cuenta con este email.", 409);

  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password) },
    });
    const session: SessionUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
    };
    await setSessionCookie(session);
    return jsonOk({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch {
    return jsonError("No se pudo crear la cuenta. Inténtalo de nuevo.", 500);
  }
}
