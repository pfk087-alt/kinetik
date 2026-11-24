"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Check, CreditCard, Loader2, Lock, ShieldCheck, ShoppingBag, Truck, Zap } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/components/cart-provider";
import { DesignPreview } from "@/components/design-preview";
import { calculateCartSummary, formatMoney, type PricingConfig } from "@/lib/pricing";
import { COUNTRY_OPTIONS } from "@/lib/constants";
import { garmentUrl } from "@/lib/garments";

interface CheckoutUser {
  name: string;
  email: string;
}

interface AddressForm {
  email: string;
  name: string;
  phone: string;
  firstName: string;
  lastName: string;
  line1: string;
  line2: string;
  city: string;
  postalCode: string;
  country: string;
  state: string;
  notes: string;
}

const STORAGE_KEY = "kinetik_checkout_v1";

function splitName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return { firstName: parts[0] ?? "", lastName: "" };
  return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] };
}

export function CheckoutClient({
  pricing,
  user,
  testMode,
  stripeReady,
  emailReady,
  cancelled,
}: {
  pricing: PricingConfig;
  user: CheckoutUser | null;
  testMode: boolean;
  stripeReady: boolean;
  emailReady: boolean;
  cancelled: boolean;
}) {
  const { items, hydrated, count } = useCart();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const summary = useMemo(() => calculateCartSummary(items, pricing), [items, pricing]);

  const [form, setForm] = useState<AddressForm>(() => {
    const names = splitName(user?.name ?? "");
    return {
      email: user?.email ?? "",
      name: user?.name ?? "",
      phone: "",
      firstName: names.firstName,
      lastName: names.lastName,
      line1: "",
      line2: "",
      city: "",
      postalCode: "",
      country: "ES",
      state: "",
      notes: "",
    };
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<AddressForm>;
        setForm((current) => ({
          ...current,
          ...saved,
          email: current.email || saved.email || "",
          name: current.name || saved.name || "",
        }));
      }
    } catch {
      // ignore
    }
  }, []);

  function update(field: keyof AddressForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!accepted) {
      setError("Debes aceptar las condiciones de compra y la política de privacidad.");
      return;
    }
    if (items.length === 0) {
      setError("Tu carrito está vacío.");
      return;
    }

    setSubmitting(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...form, notes: "" }));
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          name: form.name,
          phone: form.phone,
          notes: form.notes,
          shipping: {
            firstName: form.firstName,
            lastName: form.lastName,
            line1: form.line1,
            line2: form.line2,
            city: form.city,
            postalCode: form.postalCode,
            country: form.country,
            state: form.state,
            phone: form.phone,
          },
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
            colorHex: item.colorHex,
            model: item.model,
            personalized: item.personalized,
            designId: item.designId,
            design: item.design ?? undefined,
            printFiles: item.printFiles ?? undefined,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "No se pudo iniciar el pago.");
      }
      if (data.testMode) {
        toast.info("Pedido creado en modo de pruebas", { description: "Completa el pago simulado para confirmarlo." });
      }
      if (data.paymentUrl?.startsWith("http")) {
        window.location.href = data.paymentUrl;
      } else {
        router.push(data.paymentUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar el pago.");
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return <div className="skeleton h-[500px] rounded-3xl" />;
  }

  if (count === 0) {
    return (
      <div className="card mx-auto max-w-lg px-6 py-16 text-center">
        <ShoppingBag className="mx-auto h-8 w-8 text-zinc-600" />
        <h2 className="display mt-4 text-2xl text-white">No hay nada que pagar</h2>
        <p className="mt-2 text-sm text-zinc-500">Añade prendas al carrito para continuar con el pedido.</p>
        <Link href="/shop" className="btn-primary mt-6">Explorar catálogo</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start">
      <div className="space-y-4">
        {cancelled && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-4 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> El pago se canceló. Tu carrito sigue intacto y puedes intentarlo de nuevo.
          </div>
        )}
        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-red-500/30 bg-red-500/[0.07] p-4 text-xs text-red-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        {testMode && (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/[0.07] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Zap className="h-4 w-4" /> Modo de pruebas activo
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-amber-200/70">
              No hay Stripe configurado en este entorno. Podrás completar el pedido con un pago simulado. No se
              realizará ningún cargo ni se solicitarán datos de tarjeta. Configura <code className="rounded bg-black/25 px-1">STRIPE_SECRET_KEY</code> para activar pagos reales.
            </p>
          </div>
        )}

        <section className="panel">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">1 · Contacto</h2>
            {user ? (
              <span className="text-[10px] text-zinc-500">Sesión iniciada como {user.email}</span>
            ) : (
              <Link href="/login?redirect=/checkout" className="text-[10px] text-volt underline underline-offset-4">¿Ya tienes cuenta?</Link>
            )}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="email">Email *</label>
              <input id="email" type="email" required autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} className="input" placeholder="tu@email.com" />
            </div>
            <div>
              <label className="label" htmlFor="name">Nombre completo *</label>
              <input id="name" required autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} className="input" placeholder="Nombre y apellidos" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="phone">Teléfono *</label>
              <input id="phone" required autoComplete="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} className="input" placeholder="+34 600 000 000" />
              <p className="mt-1 text-[10px] text-zinc-600">El proveedor de impresión lo usa para la entrega. Nunca se comparte con terceros ajenos al pedido.</p>
            </div>
          </div>
          <p className="mt-4 text-[10px] text-zinc-500">
            Puedes comprar como invitado. <Link href="/register" className="text-volt underline underline-offset-2">Crea una cuenta</Link> para guardar diseños y seguir tus pedidos.
          </p>
        </section>

        <section className="panel">
          <h2 className="font-display text-lg font-semibold text-white">2 · Dirección de envío</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="firstName">Nombre *</label>
              <input id="firstName" required autoComplete="given-name" value={form.firstName} onChange={(e) => update("firstName", e.target.value)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="lastName">Apellidos *</label>
              <input id="lastName" required autoComplete="family-name" value={form.lastName} onChange={(e) => update("lastName", e.target.value)} className="input" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="line1">Dirección *</label>
              <input id="line1" required autoComplete="address-line1" value={form.line1} onChange={(e) => update("line1", e.target.value)} className="input" placeholder="Calle, número, piso" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="line2">Dirección (línea 2)</label>
              <input id="line2" autoComplete="address-line2" value={form.line2} onChange={(e) => update("line2", e.target.value)} className="input" placeholder="Escalera, puerta, referencia" />
            </div>
            <div>
              <label className="label" htmlFor="postalCode">Código postal *</label>
              <input id="postalCode" required autoComplete="postal-code" value={form.postalCode} onChange={(e) => update("postalCode", e.target.value)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="city">Ciudad *</label>
              <input id="city" required autoComplete="address-level2" value={form.city} onChange={(e) => update("city", e.target.value)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="country">País *</label>
              <select id="country" required value={form.country} onChange={(e) => update("country", e.target.value)} className="select">
                {COUNTRY_OPTIONS.map((country) => (
                  <option key={country.code} value={country.code}>{country.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="state">Provincia / estado</label>
              <input id="state" autoComplete="address-level1" value={form.state} onChange={(e) => update("state", e.target.value)} className="input" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="notes">Notas del pedido</label>
              <textarea id="notes" value={form.notes} onChange={(e) => update("notes", e.target.value)} className="textarea" placeholder="Instrucciones de entrega, referencia de equipo, nombre del jugador…" maxLength={600} />
            </div>
          </div>
        </section>

        <section className="panel">
          <h2 className="font-display text-lg font-semibold text-white">3 · Pago</h2>
          <div className="mt-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-volt/10 text-volt">
                {stripeReady ? <CreditCard className="h-5 w-5" /> : <Zap className="h-5 w-5" />}
              </div>
              <div>
                <div className="text-xs font-semibold text-white">{stripeReady ? "Stripe Checkout seguro" : "Pago simulado (modo de pruebas)"}</div>
                <div className="text-[10px] text-zinc-500">
                  {stripeReady
                    ? "Serás redirigido a Stripe. No almacenamos datos de tarjeta."
                    : "Se creará el pedido y se marcará como pagado sin cargo real."}
                </div>
              </div>
            </div>
            {!stripeReady && (
              <div className="mt-3 rounded-xl border border-white/[0.06] bg-ink-950/40 px-3 py-2 text-[10px] leading-4 text-zinc-500">
                El modo de pruebas se identifica en el panel y en los emails. Para producción, define las claves de Stripe y desactiva <code className="rounded bg-white/10 px-1">ALLOW_TEST_PAYMENTS</code>.
              </div>
            )}
          </div>
          <label className="mt-4 flex cursor-pointer items-start gap-3 text-[11px] leading-5 text-zinc-400">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-white/20 bg-ink-950 accent-volt" />
            <span>
              Acepto las{" "}
              <Link href="/legal/terminos" target="_blank" className="text-zinc-200 underline decoration-white/20 hover:text-volt">
                condiciones de compra
              </Link>{" "}
              y la{" "}
              <Link href="/legal/privacidad" target="_blank" className="text-zinc-200 underline decoration-white/20 hover:text-volt">
                política de privacidad
              </Link>
              . Entiendo que las prendas personalizadas se fabrican bajo demanda y solo se reemplazan por defectos de
              fabricación.
            </span>
          </label>
          <button type="submit" disabled={submitting || !accepted} className="btn-primary mt-5 w-full py-4">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {stripeReady ? `Pagar ${formatMoney(summary.totalCents, pricing.currency)} con Stripe` : `Confirmar pedido de prueba · ${formatMoney(summary.totalCents, pricing.currency)}`}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-zinc-600">
            <ShieldCheck className="h-3 w-3 text-volt" /> Conexión cifrada · No almacenamos datos bancarios
          </p>
        </section>
      </div>

      <aside className="panel lg:sticky lg:top-[128px]">
        <h2 className="font-display text-lg font-semibold text-white">Tu pedido</h2>
        <div className="mt-4 max-h-[340px] space-y-3 overflow-y-auto pr-1">
          {items.map((item) => (
            <div key={item.key} className="flex gap-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-ink-800 to-ink-900">
                {item.design || item.printFiles ? (
                  <DesignPreview category={item.category} colorHex={item.colorHex} design={item.design} printFiles={item.printFiles} className="h-full w-full" />
                ) : (
                  <img src={garmentUrl(item.category, item.colorHex, "front")} alt="" className="h-full w-full object-contain" />
                )}
                <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-volt px-1 text-[8px] font-bold text-ink-950">{item.quantity}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-semibold text-white">{item.name}</div>
                <div className="text-[9px] text-zinc-500">{item.color} · {item.size} · {item.model}</div>
                {item.personalized && <div className="text-[9px] text-volt">Personalizada</div>}
              </div>
              <div className="text-[11px] font-medium text-white">{formatMoney(item.unitPriceCents * item.quantity, pricing.currency)}</div>
            </div>
          ))}
        </div>
        <dl className="mt-4 space-y-2 border-t border-white/[0.08] pt-4 text-xs">
          <div className="flex justify-between text-zinc-400"><dt>Subtotal</dt><dd>{formatMoney(summary.subtotalCents, pricing.currency)}</dd></div>
          {summary.discountCents > 0 && <div className="flex justify-between text-volt"><dt>Descuento ({summary.discountPercent} %)</dt><dd>−{formatMoney(summary.discountCents, pricing.currency)}</dd></div>}
          <div className="flex justify-between text-zinc-400"><dt>Envío</dt><dd>{summary.freeShipping ? "Gratis" : formatMoney(summary.shippingCents, pricing.currency)}</dd></div>
          <div className="flex justify-between text-zinc-400"><dt>IVA ({pricing.taxPercent} %)</dt><dd>{formatMoney(summary.taxCents, pricing.currency)}</dd></div>
        </dl>
        <div className="mt-3 flex items-end justify-between border-t border-white/[0.08] pt-4">
          <span className="text-sm font-semibold text-white">Total</span>
          <span className="display text-2xl font-semibold text-white">{formatMoney(summary.totalCents, pricing.currency)}</span>
        </div>
        <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[10px] leading-4 text-zinc-500">
          <p className="flex items-center gap-2"><Truck className="h-3 w-3 text-volt" /> Producción bajo demanda con seguimiento</p>
          <p className="mt-1.5 flex items-center gap-2"><Check className="h-3 w-3 text-volt" /> Archivos de producción generados automáticamente</p>
          <p className="mt-1.5 flex items-center gap-2"><Check className="h-3 w-3 text-volt" /> {emailReady ? "Confirmación por email al instante" : "Confirmación y seguimiento con tu enlace de pedido"}</p>
        </div>
      </aside>
    </form>
  );
}
