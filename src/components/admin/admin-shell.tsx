"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Boxes,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Palette,
  Plug,
  Settings,
  ShoppingBag,
  Store,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

const nav = [
  { href: "/admin", label: "Resumen", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Pedidos", icon: ShoppingBag },
  { href: "/admin/products", label: "Productos", icon: Boxes },
  { href: "/admin/designs", label: "Diseños", icon: Palette },
  { href: "/admin/customers", label: "Clientes", icon: Users },
  { href: "/admin/sales", label: "Ventas y facturación", icon: BarChart3 },
  { href: "/admin/settings", label: "Precios y márgenes", icon: Settings },
  { href: "/admin/integrations", label: "Integraciones", icon: Plug },
  { href: "/admin/emails", label: "Emails", icon: Mail },
];

export function AdminShell({
  user,
  testMode,
  children,
}: {
  user: SessionUser;
  testMode: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link href="/admin" className="flex items-center gap-2">
          <span className="display text-lg font-bold tracking-[0.18em] text-white">KINETIK<span className="text-volt">.</span></span>
          <span className="rounded border border-volt/25 bg-volt/[0.08] px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-volt">Admin</span>
        </Link>
        <button type="button" onClick={() => setOpen(false)} className="text-zinc-500 lg:hidden" aria-label="Cerrar menú"><X className="h-5 w-5" /></button>
      </div>

      {testMode && (
        <div className="mx-4 mb-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3 py-2 text-[9px] font-medium leading-4 text-amber-300">
          Modo pruebas activo · pagos y/o POD simulados
        </div>
      )}

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {nav.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition",
                active ? "bg-volt/[0.09] text-volt" : "text-zinc-400 hover:bg-white/[0.04] hover:text-white",
              )}
            >
              <span className="flex items-center gap-2.5"><item.icon className="h-4 w-4" /> {item.label}</span>
              {active && <ChevronRight className="h-3.5 w-3.5" />}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.07] p-3">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-volt/10 text-[10px] font-bold text-volt">
            {user.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-semibold text-white">{user.name}</div>
            <div className="truncate text-[9px] text-zinc-500">{user.email}</div>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Link href="/" className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2 text-[10px] text-zinc-400 transition hover:text-white">
            <Store className="h-3 w-3" /> Tienda
          </Link>
          <button type="button" onClick={logout} className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2 text-[10px] text-zinc-400 transition hover:text-white">
            <LogOut className="h-3 w-3" /> Salir
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ink-950 print:bg-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] border-r border-white/[0.07] bg-ink-900/60 backdrop-blur-xl lg:block print:hidden">
        {sidebar}
      </aside>

      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setOpen(false)} />
          <aside className="fixed inset-y-0 left-0 z-50 w-[260px] border-r border-white/[0.07] bg-ink-900 lg:hidden">{sidebar}</aside>
        </>
      )}

      <div className="lg:pl-[236px] print:pl-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.07] bg-ink-950/85 px-4 backdrop-blur-xl md:px-6 print:hidden">
          <button type="button" onClick={() => setOpen(true)} className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-zinc-300 lg:hidden" aria-label="Abrir menú">
            <Menu className="h-4 w-4" />
          </button>
          <div className="hidden items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-zinc-500 sm:flex">
            <Package className="h-3.5 w-3.5 text-volt" /> Centro de control KINETIK
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[10px] text-zinc-600 sm:inline">Producción bajo demanda</span>
            <span className={cn("badge", testMode ? "border-amber-400/25 bg-amber-400/[0.07] text-amber-300" : "border-volt/25 bg-volt/[0.07] text-volt")}>
              {testMode ? "Modo test" : "Producción"}
            </span>
          </div>
        </header>
        <div className="p-4 md:p-6 xl:p-8 print:p-0">{children}</div>
      </div>
    </div>
  );
}
