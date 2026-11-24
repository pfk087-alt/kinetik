import Link from "next/link";
import { ArrowUpRight, Instagram, Mail, MapPin } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import type { CompanyInfo } from "@/lib/company";

export function SiteFooter({ company }: { company: CompanyInfo }) {
  return (
    <footer className="mt-24 border-t border-white/[0.07] bg-ink-950">
      <div className="container-x py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="display text-2xl font-bold tracking-[0.18em]">
              KINETIK<span className="text-volt">.</span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-6 text-zinc-500">
              Ropa deportiva personalizada, fabricada bajo demanda. Sin inventario, sin mínimos y con la calidad de
              producción profesional. Tu marca, tu diseño, tus reglas.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["Stripe", "Visa", "Mastercard", "Apple Pay"].map((item) => (
                <span key={item} className="rounded-md border border-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {item}
                </span>
              ))}
            </div>
            <div className="mt-6 space-y-2 text-xs text-zinc-500">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-volt" /> Producción en Europa · Envío mundial
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-volt" /> {company.supportEmail}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Tienda</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {CATEGORIES.slice(0, 5).map((category) => (
                <li key={category.key}>
                  <Link href={`/shop?category=${category.key}`} className="text-zinc-400 transition hover:text-white">
                    {category.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/shop" className="inline-flex items-center gap-1 text-volt">
                  Ver todo <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Estudio</h3>
            <ul className="mt-5 space-y-3 text-sm">
              <li><Link href="/customize" className="text-zinc-400 transition hover:text-white">Editor de diseño</Link></li>
              <li><Link href="/#como-funciona" className="text-zinc-400 transition hover:text-white">Cómo funciona</Link></li>
              <li><Link href="/#calidad" className="text-zinc-400 transition hover:text-white">Calidad y tejidos</Link></li>
              <li><Link href="/shop?category=kit" className="text-zinc-400 transition hover:text-white">Equipaciones de equipo</Link></li>
              <li><Link href="/account" className="text-zinc-400 transition hover:text-white">Seguimiento de pedidos</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Ayuda</h3>
            <ul className="mt-5 space-y-3 text-sm">
              <li><Link href="/account" className="text-zinc-400 transition hover:text-white">Mi cuenta</Link></li>
              <li><Link href="/cart" className="text-zinc-400 transition hover:text-white">Carrito</Link></li>
              <li><Link href="/login" className="text-zinc-400 transition hover:text-white">Iniciar sesión</Link></li>
              <li><Link href="/register" className="text-zinc-400 transition hover:text-white">Crear cuenta</Link></li>
              <li>
                <span className="inline-flex items-center gap-2 text-zinc-600">
                  <Instagram className="h-3.5 w-3.5" /> @kinetik.sport
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-6 text-[11px] text-zinc-600 md:flex-row md:items-center">
          <p>© {new Date().getFullYear()} KINETIK Custom Sportswear. Todos los derechos reservados.</p>
          <p className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/legal/terminos" className="transition hover:text-zinc-300">Términos</Link>
            <Link href="/legal/privacidad" className="transition hover:text-zinc-300">Privacidad</Link>
            <Link href="/legal/envios-devoluciones" className="transition hover:text-zinc-300">Envíos y devoluciones</Link>
            <span>Hecho con rendimiento.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
