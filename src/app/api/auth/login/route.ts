import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, verifyPassword, type SessionUser } from "@/lib/auth";
import { loginSchema, zodMessage } from "@/lib/validation";
import { jsonError, jsonOk, getClientIp, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const limit = rateLimit(`login:${getClientIp(request)}`, 12, 10 * 60 * 1000);
  if (!limit.ok) return jsonError("Demasiados intentos. Espera unos minutos.", 429);

  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return jsonError(zodMessage(parsed.error), 422);

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return jsonError("Email o contraseña incorrectos.", 401);
  }

  const session: SessionUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
  };
  await setSessionCookie(session);
  return jsonOk({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}
