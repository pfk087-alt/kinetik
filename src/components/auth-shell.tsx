import Link from "next/link";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { garmentUrl } from "@/lib/garments";

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footnote,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footnote?: React.ReactNode;
}) {
  return (
    <div className="container-x py-10 md:py-16">
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-stretch">
        <div className="relative order-2 hidden overflow-hidden rounded-[32px] border border-white/[0.08] bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-10 lg:order-1 lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 grid-lines opacity-40" />
          <div className="absolute -left-20 top-1/3 h-80 w-80 rounded-full bg-volt/10 blur-3xl" />
          <div className="relative">
            <div className="eyebrow">KINETIK Studio</div>
            <h2 className="display mt-4 max-w-sm text-4xl leading-[1.02] text-white">
              Tu cuenta. Tus diseños. Tu equipo.
            </h2>
            <ul className="mt-7 space-y-3 text-xs text-zinc-400">
              {["Guarda y reutiliza tus diseños", "Sigue cada pedido en tiempo real", "Recibe alertas de fabricación y envío", "Gestiona equipos y pedidos repetidos"].map((item) => (
                <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-volt" /> {item}</li>
              ))}
            </ul>
          </div>
          <div className="relative mt-10 flex items-end justify-between">
            <img
              src={garmentUrl("hoodie", "#F4F5F2", "front")}
              alt="Sudadera KINETIK"
              className="w-[52%] rotate-[-6deg] drop-shadow-[0_30px_60px_rgba(0,0,0,0.5)]"
            />
            <div className="mb-6 rounded-2xl border border-white/10 bg-ink-950/70 p-4 backdrop-blur">
              <div className="flex items-center gap-1 text-volt">{Array.from({ length: 5 }).map((_, i) => <Sparkles key={i} className="h-3 w-3" />)}</div>
              <p className="mt-2 max-w-[180px] text-[10px] leading-4 text-zinc-400">“Del diseño al pedido en minutos. La calidad es de otro nivel.”</p>
            </div>
          </div>
        </div>

        <div className="order-1 flex flex-col justify-center lg:order-2 lg:px-6">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-xs text-zinc-500 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Volver a la tienda
          </Link>
          <div className="mx-auto w-full max-w-md">
            <div className="eyebrow">{eyebrow}</div>
            <h1 className="display mt-2 text-4xl leading-[1.02] text-white">{title}</h1>
            <p className="mt-3 text-sm leading-6 text-zinc-500">{subtitle}</p>
            <div className="mt-7">{children}</div>
            {footnote && <div className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-[10px] leading-5 text-zinc-500">{footnote}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
