import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  Globe2,
  Layers,
  Move,
  Recycle,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Type,
  Upload,
  Zap,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPricingConfig } from "@/lib/settings";
import { resolveBasePriceCents } from "@/lib/pricing";
import { CATEGORIES } from "@/lib/constants";
import { garmentUrl } from "@/lib/garments";
import { parseColors } from "@/lib/orders";
import { ProductCard } from "@/components/product-card";

export const dynamic = "force-dynamic";

const steps = [
  {
    icon: Layers,
    title: "Elige tu prenda",
    text: "Camisetas, compresión, sudaderas, shorts, leggings o equipaciones completas.",
  },
  {
    icon: Upload,
    title: "Sube tu diseño",
    text: "Logos en PNG, JPG o SVG. También textos, colores y composiciones propias.",
  },
  {
    icon: Eye,
    title: "Previsualiza en 3D",
    text: "Delantera, trasera y mangas. Mueve, escala y rota cada elemento en tiempo real.",
  },
  {
    icon: Truck,
    title: "Recíbelo en casa",
    text: "Fabricamos bajo demanda y enviamos con seguimiento. Sin mínimos de pedido.",
  },
];

const promises = [
  {
    icon: Zap,
    title: "Sin inventario",
    text: "Cada prenda se fabrica cuando se vende. Cero stock, cero riesgo, cero desperdicio.",
  },
  {
    icon: ShieldCheck,
    title: "Calidad de impresión",
    text: "Archivos de producción a 300 DPI, con gestión de color y originales conservados.",
  },
  {
    icon: Globe2,
    title: "Envío internacional",
    text: "Producción europea y entrega global con seguimiento de principio a fin.",
  },
  {
    icon: Recycle,
    title: "Bajo demanda",
    text: "Producimos solo lo que se pide. Menos excedentes, más responsabilidad.",
  },
];

const testimonials = [
  {
    quote:
      "Lanzamos la equipación del club en una tarde. La previsualización era exacta y los jugadores fliparon con la calidad.",
    name: "Nordic Run Club",
    role: "Club de running · 180 socios",
    initials: "NR",
  },
  {
    quote:
      "El editor es tan simple que mi equipo de diseño no tuvo que tocar nada. Subimos el logo, elegimos colores y listo.",
    name: "Lucía Martín",
    role: "Fundadora de Studio Move",
    initials: "LM",
  },
  {
    quote:
      "Pedidos automatizados, seguimiento automático y márgenes claros. Por fin una tienda de merch que escala sola.",
    name: "Marc Oliver",
    role: "Creador de contenido",
    initials: "MO",
  },
];

export default async function HomePage() {
  const [featuredProducts, allProducts, pricing] = await Promise.all([
    prisma.product.findMany({
      where: { active: true, featured: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 4,
    }),
    prisma.product.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }],
      take: 8,
    }),
    getPricingConfig(),
  ]);

  const products = featuredProducts.length >= 4 ? featuredProducts : allProducts.slice(0, 4);
  const cards = products.map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category as (typeof CATEGORIES)[number]["key"],
    badge: product.badge,
    primaryColor: product.primaryColor,
    colors: parseColors(product.colors),
    priceCents: resolveBasePriceCents(product, pricing),
    compareAtCents: product.compareAtCents,
    customizable: product.customizable,
    currency: pricing.currency,
  }));

  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative border-b border-white/[0.06]">
        <div className="absolute inset-0 grid-lines opacity-60" />
        <div className="absolute inset-0 hero-glow" />
        <div className="container-x relative grid min-h-[calc(100vh-118px)] items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-volt/25 bg-volt/[0.06] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-volt">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-volt" />
              Estudio de ropa deportiva bajo demanda
            </div>
            <h1 className="display mt-6 text-[clamp(3.2rem,8vw,6.7rem)] leading-[0.88] text-white">
              Tu equipo.
              <br />
              Tu diseño.
              <br />
              <span className="text-stroke">Cero límites.</span>
            </h1>
            <p className="mt-7 max-w-lg text-[15px] leading-7 text-zinc-400">
              Crea ropa deportiva tan única como tu equipo. Sube tu logo, personaliza cada detalle y
              previsualiza el resultado antes de comprar. Nosotros la fabricamos y te la enviamos.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/customize" className="btn-primary px-7 py-3.5">
                Diseñar mi prenda <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/shop" className="btn-secondary px-7 py-3.5">
                Explorar catálogo
              </Link>
            </div>
            <div className="mt-12 grid max-w-lg grid-cols-3 gap-5 border-t border-white/[0.08] pt-6">
              {[
                { value: "7+", label: "Prendas base" },
                { value: "300", label: "DPI de impresión" },
                { value: "0", label: "Mínimos de pedido" },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="display text-2xl font-semibold text-white">{stat.value}</div>
                  <div className="mt-1 text-[10px] uppercase tracking-[0.15em] text-zinc-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative animate-fade-up animate-delay-2">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px]">
              <div className="absolute left-1/2 top-1/2 h-[76%] w-[76%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-volt/[0.09] blur-2xl" />
              <div className="absolute inset-x-[4%] top-[3%] h-[92%] rounded-[40%] border border-volt/20" />
              <img
                src={garmentUrl("hoodie", "#F4F5F2", "front")}
                alt="Sudadera KINETIK personalizable"
                className="absolute left-0 top-[10%] w-[52%] -rotate-[9deg] drop-shadow-[0_35px_60px_rgba(0,0,0,0.55)]"
              />
              <img
                src={garmentUrl("tshirt", "#0B0F14", "front")}
                alt="Camiseta técnica KINETIK personalizable"
                className="absolute right-0 top-[4%] w-[58%] rotate-[5deg] drop-shadow-[0_40px_70px_rgba(0,0,0,0.6)]"
              />
              <div className="absolute left-[6%] top-[8%] rounded-2xl border border-white/10 bg-ink-900/80 px-4 py-3 backdrop-blur-xl">
                <div className="text-[9px] uppercase tracking-[0.2em] text-zinc-500">Previsualización</div>
                <div className="mt-1 flex items-center gap-2 text-xs font-semibold text-white">
                  <span className="h-2 w-2 rounded-full bg-volt" /> Actualización en vivo
                </div>
              </div>
              <div className="absolute bottom-[10%] right-[2%] w-[58%] rounded-2xl border border-white/10 bg-ink-900/85 p-4 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">Tu diseño</span>
                  <Sparkles className="h-3.5 w-3.5 text-volt" />
                </div>
                <div className="mt-2 flex items-end justify-between">
                  <div>
                    <div className="font-display text-sm font-semibold text-white">Apex Performance Tee</div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">Negro · M · Personalizada</div>
                  </div>
                  <div className="text-sm font-semibold text-volt">34,80 €</div>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[86%] rounded-full bg-volt" />
                </div>
                <div className="mt-1.5 text-[9px] text-zinc-600">Archivo de producción listo · 300 DPI</div>
              </div>
              <div className="absolute bottom-[2%] left-[2%] flex items-center gap-2 rounded-full border border-white/10 bg-ink-950/80 px-3 py-2 backdrop-blur">
                <div className="flex -space-x-1">
                  {["#C8FF3D", "#FF5A1F", "#F4F5F2"].map((color) => (
                    <span key={color} className="h-4 w-4 rounded-full border border-ink-950" style={{ backgroundColor: color }} />
                  ))}
                </div>
                <span className="text-[9px] uppercase tracking-[0.14em] text-zinc-400">+8 colores</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-y border-white/[0.07] bg-volt py-3">
          <div className="flex overflow-hidden">
            <div className="flex min-w-full shrink-0 animate-marquee items-center gap-8 whitespace-nowrap pr-8 text-[11px] font-bold uppercase tracking-[0.22em] text-ink-950">
              {Array.from({ length: 2 }).map((_, group) => (
                <span key={group} className="flex items-center gap-8">
                  Diseña <span className="text-ink-950/40">✦</span> Personaliza <span className="text-ink-950/40">✦</span> Previsualiza
                  <span className="text-ink-950/40">✦</span> Fabricamos <span className="text-ink-950/40">✦</span> Enviamos a todo el mundo
                  <span className="text-ink-950/40">✦</span>
                </span>
              ))}
            </div>
            <div className="flex min-w-full shrink-0 animate-marquee items-center gap-8 whitespace-nowrap pr-8 text-[11px] font-bold uppercase tracking-[0.22em] text-ink-950" aria-hidden>
              {Array.from({ length: 2 }).map((_, group) => (
                <span key={group} className="flex items-center gap-8">
                  Diseña <span className="text-ink-950/40">✦</span> Personaliza <span className="text-ink-950/40">✦</span> Previsualiza
                  <span className="text-ink-950/40">✦</span> Fabricamos <span className="text-ink-950/40">✦</span> Enviamos a todo el mundo
                  <span className="text-ink-950/40">✦</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORÍAS */}
      <section className="container-x py-20 md:py-28">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="eyebrow">01 — El catálogo</div>
            <h2 className="display mt-3 max-w-2xl text-4xl leading-[1.02] text-white md:text-5xl">
              Elige tu campo de juego.
            </h2>
          </div>
          <Link href="/shop" className="btn-secondary btn-sm w-fit">
            Ver todas las prendas <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {CATEGORIES.map((category, index) => (
            <Link
              key={category.key}
              href={`/shop?category=${category.key}`}
              className={`group relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-b from-ink-800 to-ink-900 p-5 transition hover:border-volt/25 ${
                index === 0 ? "md:col-span-2 md:row-span-1" : ""
              } ${index === 6 ? "col-span-2 md:col-span-1" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="relative z-10">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">{String(index + 1).padStart(2, "0")}</div>
                  <h3 className={`mt-2 font-display font-semibold text-white ${index === 0 ? "text-2xl" : "text-base"}`}>
                    {category.label}
                  </h3>
                  <p className={`mt-1 text-xs leading-5 text-zinc-500 ${index === 0 ? "max-w-[220px]" : "hidden"}`}>
                    {category.description}
                  </p>
                </div>
                <ArrowUpRight className="relative z-10 h-4 w-4 text-zinc-600 transition group-hover:text-volt" />
              </div>
              <div className={`relative mx-auto mt-2 ${index === 0 ? "h-52" : "h-32"}`}>
                <img
                  src={garmentUrl(category.key, index === 4 ? "#14532D" : index === 2 ? "#9CA3AF" : "#0B0F14", "front")}
                  alt={category.label}
                  loading="lazy"
                  className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(200,255,61,0.05),transparent_65%)] opacity-0 transition group-hover:opacity-100" />
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="border-y border-white/[0.06] bg-ink-900/40">
        <div className="container-x py-20 md:py-28">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <div className="eyebrow">02 — Lo más querido</div>
              <h2 className="display mt-3 max-w-2xl text-4xl leading-[1.02] text-white md:text-5xl">
                Bases premium. Diseños infinitos.
              </h2>
            </div>
            <Link href="/shop" className="btn-secondary btn-sm w-fit">
              Comprar todo <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* EDITOR */}
      <section className="container-x py-20 md:py-28" id="como-funciona">
        <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
          <div>
            <div className="eyebrow">03 — El editor</div>
            <h2 className="display mt-3 text-4xl leading-[1.02] text-white md:text-5xl">
              Del logo al pedido en minutos.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-zinc-400">
              Un editor visual pensado para que cualquiera pueda crear una prenda profesional. Sin software de
              diseño, sin plantillas rígidas y sin esperas.
            </p>
            <div className="mt-9 space-y-1">
              {steps.map((step, index) => (
                <div key={step.title} className="group flex gap-4 rounded-2xl border border-transparent p-4 transition hover:border-white/[0.07] hover:bg-white/[0.02]">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-ink-900 text-volt">
                    <step.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold tracking-[0.16em] textzinc-600" style={{ color: "#4b5563" }}>
                        0{index + 1}
                      </span>
                      <h3 className="font-display text-sm font-semibold text-white">{step.title}</h3>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-zinc-500">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/customize" className="btn-primary mt-8">
              Abrir el editor <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative overflow-hidden rounded-[36px] border border-white/[0.08] bg-gradient-to-b from-ink-800/80 to-ink-950 p-6 md:p-10">
            <div className="absolute inset-0 grid-lines opacity-40" />
            <div className="relative mx-auto max-w-[420px]">
              <div className="relative aspect-[4/5]">
                <div className="absolute inset-0 rounded-[38%] border border-volt/15" />
                <img
                  src={garmentUrl("tshirt", "#0B0F14", "front")}
                  alt="Editor de personalización"
                  className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]"
                />
                <div className="absolute left-[34%] top-[29%] w-[32%] text-center">
                  <div className="border-y border-volt/60 py-1.5 font-display text-[clamp(0.75rem,2.2vw,1.15rem)] font-bold uppercase leading-tight tracking-[0.08em] text-volt">
                    Tu marca
                    <br />
                    aquí
                  </div>
                </div>
                <div className="absolute left-[30%] top-[18%] h-[46%] w-[40%] border border-dashed border-volt/50">
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-volt px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-ink-950">
                    Área de impresión
                  </span>
                  {["-left-1 -top-1", "-right-1 -top-1", "-bottom-1 -left-1", "-bottom-1 -right-1"].map((pos) => (
                    <span key={pos} className={`absolute ${pos} h-2 w-2 border border-volt bg-ink-950`} />
                  ))}
                </div>
                <div className="absolute right-0 top-[20%] rounded-xl border border-white/10 bg-ink-900/90 px-3 py-2 backdrop-blur">
                  <div className="flex items-center gap-2 text-[10px] text-zinc-400"><Move className="h-3 w-3 text-volt" /> Arrastra y coloca</div>
                </div>
                <div className="absolute bottom-[20%] left-0 rounded-xl border border-white/10 bg-ink-900/90 px-3 py-2 backdrop-blur">
                  <div className="flex items-center gap-2 text-[10px] text-zinc-400"><Type className="h-3 w-3 text-volt" /> Texto sin límites</div>
                </div>
              </div>
            </div>
            <div className="relative mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-ink-950/70 p-4">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-volt/10 text-volt"><Check className="h-4 w-4" /></div>
                <div>
                  <div className="text-xs font-semibold text-white">Archivos de producción incluidos</div>
                  <div className="text-[10px] text-zinc-500">Original conservado · PNG 300 DPI · gestión de color</div>
                </div>
              </div>
              <span className="badge border-volt/25 bg-volt/10 text-volt">Automático</span>
            </div>
          </div>
        </div>
      </section>

      {/* PROMESAS */}
      <section className="border-y border-white/[0.06] bg-ink-900/40" id="calidad">
        <div className="container-x py-20 md:py-24">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {promises.map((promise) => (
              <div key={promise.title} className="card p-6 transition hover:border-white/15">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-volt/[0.08] text-volt">
                  <promise.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-6 font-display text-lg font-semibold text-white">{promise.title}</h3>
                <p className="mt-2 text-xs leading-6 text-zinc-500">{promise.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EQUIPOS CTA */}
      <section className="container-x py-20 md:py-24">
        <div className="relative overflow-hidden rounded-[36px] border border-volt/20 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950">
          <div className="absolute -right-10 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full bg-volt/10 blur-3xl" />
          <div className="relative grid items-center gap-8 p-8 md:p-14 lg:grid-cols-2">
            <div>
              <div className="eyebrow">Para clubes y marcas</div>
              <h2 className="display mt-3 text-4xl leading-[1.02] text-white md:text-5xl">
                Viste a todo tu equipo.
                <br />
                <span className="text-volt">Sin mínimos.</span>
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-zinc-400">
                Equipaciones completas con escudo, nombres y dorsales. Cada jugador recibe su talla y su
                personalización. Tú gestionas el pedido desde un único panel.
              </p>
              <ul className="mt-6 space-y-2 text-xs text-zinc-400">
                {["Precios por volumen automáticos", "Diseño de kit completo", "Envío directo a cada jugador", "Facturación y seguimiento centralizados"].map((item) => (
                  <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-volt" /> {item}</li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/shop?category=kit" className="btn-primary">Ver equipaciones</Link>
                <Link href="/customize" className="btn-secondary">Diseñar un kit</Link>
              </div>
            </div>
            <div className="relative">
              <img
                src={garmentUrl("kit", "#C8FF3D", "front")}
                alt="Equipación deportiva personalizada"
                className="mx-auto w-[74%] max-w-[360px] drop-shadow-[0_40px_80px_rgba(0,0,0,0.6)]"
              />
              <div className="absolute bottom-2 left-0 rounded-2xl border border-white/10 bg-ink-950/80 p-4 backdrop-blur">
                <div className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">Pedido de equipo</div>
                <div className="mt-1 font-display text-sm font-semibold text-white">24 jugadores · 3 tallas</div>
                <div className="mt-2 text-[10px] text-volt">Ahorro automático del 15 %</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIOS */}
      <section className="container-x pb-20 md:pb-28">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="eyebrow">04 — La comunidad</div>
            <h2 className="display mt-3 text-4xl leading-[1.02] text-white md:text-5xl">Hecho para moverse.</h2>
          </div>
          <div className="hidden items-center gap-1 text-volt sm:flex">
            {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-volt" />)}
          </div>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <figure key={testimonial.name} className="card flex flex-col justify-between p-6">
              <div>
                <div className="flex gap-0.5 text-volt">
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-3 w-3 fill-volt" />)}
                </div>
                <blockquote className="mt-5 text-sm leading-7 text-zinc-300">“{testimonial.quote}”</blockquote>
              </div>
              <figcaption className="mt-7 flex items-center gap-3 border-t border-white/[0.07] pt-5">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-volt/10 text-[10px] font-bold text-volt">
                  {testimonial.initials}
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">{testimonial.name}</div>
                  <div className="text-[10px] text-zinc-500">{testimonial.role}</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="container-x pb-10">
        <div className="relative overflow-hidden rounded-[40px] bg-volt px-7 py-14 text-ink-950 md:px-16 md:py-20">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border-[38px] border-ink-950/10" />
          <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full border-[50px] border-ink-950/5" />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.4fr_0.6fr]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-ink-950/60">Empieza hoy</div>
              <h2 className="display mt-3 max-w-2xl text-4xl leading-[0.98] md:text-6xl">
                Tu próxima equipación aún no existe.
              </h2>
              <p className="mt-5 max-w-lg text-sm font-medium leading-6 text-ink-950/70">
                Crea tu diseño, compártelo con tu equipo y recíbelo fabricado en días. Sin pedidos mínimos.
              </p>
            </div>
            <div className="flex flex-col gap-3 md:items-end">
              <Link href="/customize" className="btn bg-ink-950 px-8 py-4 text-white hover:bg-ink-800">
                Crear mi diseño <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/shop" className="text-xs font-semibold text-ink-950/70 underline underline-offset-4 hover:text-ink-950">
                O explora el catálogo
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
