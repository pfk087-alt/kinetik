"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  User,
  X,
  Zap,
} from "lucide-react";
import { useCart } from "./cart-provider";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

const navLinks = [
  { href: "/shop", label: "Tienda" },
  { href: "/customize", label: "Personalizar" },
  { href: "/shop?category=kit", label: "Equipos" },
  { href: "/#como-funciona", label: "Cómo funciona" },
];

export function SiteHeader({ user, testMode }: { user: SessionUser | null; testMode: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { count, hydrated } = useCart();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50">
      {testMode && (
        <div className="bg-amber-400/95 px-4 py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-950">
          <span className="inline-flex items-center gap-1.5">
            <Zap className="h-3 w-3" /> Entorno de pruebas · pagos simulados · producción POD en modo test
          </span>
        </div>
      )}
      <div className="bg-volt text-ink-950">
        <div className="container-x flex h-8 items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em]">
          <span className="hidden sm:block">Diseñado por ti · fabricado bajo demanda</span>
          <span className="sm:hidden">Fabricado bajo demanda</span>
          <span>Envío gratis desde 100 € · Devolución 30 días</span>
        </div>
      </div>
      <div className="border-b border-white/[0.07] bg-ink-950/85 backdrop-blur-xl">
        <div className="container-x flex h-[70px] items-center justify-between gap-4">
          <Link href="/" className="group flex items-center gap-2" aria-label="KINETIK inicio">
            <span className="display text-[22px] font-bold tracking-[0.18em] text-white">
              KINETIK<span className="text-volt">.</span>
            </span>
            <span className="mt-1 hidden text-[8px] font-medium uppercase tracking-[0.22em] text-zinc-500 lg:block">
              custom
              <br />
              sportswear
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href.split("?")[0]));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-full px-4 py-2 text-[13px] font-medium transition",
                    active ? "bg-white/[0.07] text-white" : "text-zinc-400 hover:bg-white/5 hover:text-white",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="hidden items-center gap-2 rounded-full border border-volt/25 bg-volt/[0.07] px-3.5 py-2 text-xs font-semibold text-volt transition hover:bg-volt/15 md:inline-flex"
              >
                <LayoutDashboard className="h-3.5 w-3.5" /> Panel
              </Link>
            )}
            <Link
              href={user ? "/account" : "/login"}
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white sm:flex"
            >
              <User className="h-4 w-4" />
              <span className="max-w-[110px] truncate">{user ? user.name.split(" ")[0] : "Acceder"}</span>
            </Link>
            <Link
              href="/cart"
              className="relative inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-volt/40 hover:bg-volt/10"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Carrito</span>
              <span className={cn("grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold", count > 0 ? "bg-volt text-ink-950" : "bg-white/10 text-zinc-300")}>
                {hydrated ? count : 0}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white lg:hidden"
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="border-b border-white/10 bg-ink-950/98 backdrop-blur-xl lg:hidden">
          <nav className="container-x flex flex-col py-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b border-white/[0.06] py-3.5 text-sm text-zinc-200"
              >
                {link.label}
                <ArrowUpRight className="h-4 w-4 text-zinc-600" />
              </Link>
            ))}
            <Link href={user ? "/account" : "/login"} onClick={() => setOpen(false)} className="flex items-center gap-2 border-b border-white/[0.06] py-3.5 text-sm text-zinc-200">
              <User className="h-4 w-4" /> {user ? "Mi cuenta" : "Iniciar sesión"}
            </Link>
            {user?.role === "ADMIN" && (
              <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 border-b border-white/[0.06] py-3.5 text-sm text-volt">
                <LayoutDashboard className="h-4 w-4" /> Panel de administración
              </Link>
            )}
            {user && (
              <button type="button" onClick={logout} className="flex items-center gap-2 py-3.5 text-left text-sm text-zinc-400">
                <LogOut className="h-4 w-4" /> Cerrar sesión
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
