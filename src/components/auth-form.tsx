"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Loader2, Lock, Mail, User } from "lucide-react";

export function AuthForm({ mode, redirectTo }: { mode: "login" | "register"; redirectTo?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const payload =
      mode === "register"
        ? {
            name: String(formData.get("name") ?? ""),
            email: String(formData.get("email") ?? ""),
            password: String(formData.get("password") ?? ""),
          }
        : {
            email: String(formData.get("email") ?? ""),
            password: String(formData.get("password") ?? ""),
          };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "No se pudo completar la operación.");
      const destination = redirectTo || (data.user?.role === "ADMIN" ? "/admin" : "/account");
      router.push(destination);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/[0.07] p-3 text-xs text-red-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {mode === "register" && (
        <div>
          <label htmlFor="name" className="label">Nombre completo</label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
            <input id="name" name="name" required minLength={2} autoComplete="name" className="input pl-10" placeholder="Tu nombre" />
          </div>
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
          <input id="email" name="email" type="email" required autoComplete="email" className="input pl-10" placeholder="tu@email.com" />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="label">Contraseña</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={mode === "register" ? 8 : 1}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            className="input pl-10"
            placeholder={mode === "register" ? "Mínimo 8 caracteres" : "Tu contraseña"}
          />
        </div>
        {mode === "register" && <p className="mt-1 text-[10px] text-zinc-600">Mínimo 8 caracteres. Usa una contraseña única.</p>}
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "register" ? "Crear cuenta" : "Entrar"}
        {!loading && <ArrowRight className="h-4 w-4" />}
      </button>

      <p className="text-center text-xs text-zinc-500">
        {mode === "login" ? (
          <>¿No tienes cuenta? <Link href={`/register${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`} className="text-volt underline underline-offset-4">Crear una</Link></>
        ) : (
          <>¿Ya tienes cuenta? <Link href={`/login${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`} className="text-volt underline underline-offset-4">Iniciar sesión</Link></>
        )}
      </p>
    </form>
  );
}
