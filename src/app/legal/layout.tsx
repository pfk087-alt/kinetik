import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Información legal",
  description: "Términos, privacidad, envíos y devoluciones de KINETIK.",
};

const links = [
  { href: "/legal/terminos", label: "Términos de compra" },
  { href: "/legal/privacidad", label: "Privacidad" },
  { href: "/legal/envios-devoluciones", label: "Envíos y devoluciones" },
];

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-x py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <div className="eyebrow">Información legal</div>
        <nav className="mt-4 flex flex-wrap gap-2">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="chip">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-8">{children}</div>
        <div className="mt-12 border-t border-white/[0.07] pt-6 text-[11px] text-zinc-600">
          <p>
            Este documento es una plantilla operativa. Antes de publicar la tienda, revisa y adapta el contenido a la
            normativa de tu país y a los datos reales de tu empresa.
          </p>
          <p className="mt-2">
            <Link href="/" className="text-zinc-400 hover:text-volt">
              Volver a la tienda
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
