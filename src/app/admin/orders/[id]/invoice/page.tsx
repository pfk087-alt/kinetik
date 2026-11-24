import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { adminParse } from "@/lib/admin";
import { STATUS_LABELS } from "@/lib/constants";
import { InvoiceActions } from "@/components/admin/invoice-actions";

export const metadata: Metadata = { title: "Factura · Admin" };
export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) notFound();

  const address = adminParse<{
    firstName?: string; lastName?: string; line1?: string; line2?: string; city?: string; postalCode?: string; country?: string; state?: string;
  }>(order.shippingAddress, {});

  const company = {
    name: process.env.COMPANY_NAME || "KINETIK Sportswear S.L.",
    taxId: process.env.COMPANY_TAX_ID || "B-00000000",
    address: process.env.COMPANY_ADDRESS || "Carrer de la Marina 120 · 08013 Barcelona · España",
    email: process.env.COMPANY_EMAIL || "facturacion@kinetik.com",
  };

  const taxable = order.subtotalCents - order.discountCents + order.shippingCents;
  const taxRate = taxable > 0 ? (order.taxCents / taxable) * 100 : 0;
  const isDemo = Boolean(order.notes?.includes("[DEMO]"));

  return (
    <div className="space-y-4">
      <InvoiceActions orderId={order.id} />

      <article className="mx-auto max-w-[860px] overflow-hidden rounded-2xl bg-white text-ink-950 shadow-panel print:max-w-none print:rounded-none print:shadow-none">
        <header className="flex flex-col justify-between gap-6 bg-ink-950 px-8 py-7 text-white sm:flex-row sm:items-start">
          <div>
            <div className="font-display text-2xl font-bold tracking-[0.18em]">KINETIK<span className="text-volt">.</span></div>
            <div className="mt-1 text-[10px] uppercase tracking-[0.22em] text-zinc-400">Custom sportswear</div>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">Factura</div>
            <div className="mt-1 font-display text-xl font-semibold">F-{order.orderNumber}</div>
            <div className="mt-1 text-[11px] text-zinc-400">{formatDate(order.createdAt)}</div>
          </div>
        </header>

        <div className="px-8 py-7">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Emisor</div>
              <div className="mt-2 text-xs leading-5 text-zinc-700">
                <strong className="text-ink-950">{company.name}</strong><br />
                NIF {company.taxId}<br />
                {company.address}<br />
                {company.email}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Facturar a</div>
              <div className="mt-2 text-xs leading-5 text-zinc-700">
                <strong className="text-ink-950">{order.customerName}</strong><br />
                {address.line1}{address.line2 ? <><br />{address.line2}</> : null}<br />
                {address.postalCode} {address.city}{address.state ? `, ${address.state}` : ""}<br />
                {address.country}<br />
                {order.email}
              </div>
            </div>
          </div>

          <div className="mt-7 overflow-hidden rounded-xl border border-zinc-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-zinc-100 text-[9px] uppercase tracking-[0.12em] text-zinc-600">
                  <th className="px-4 py-3 font-semibold">Descripción</th>
                  <th className="px-3 py-3 text-center font-semibold">Ud.</th>
                  <th className="px-3 py-3 text-right font-semibold">Precio</th>
                  <th className="px-4 py-3 text-right font-semibold">Importe</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className="border-t border-zinc-200 text-zinc-700">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink-950">{item.name}</div>
                      <div className="mt-0.5 text-[10px] text-zinc-500">
                        Talla {item.size} · {item.color} · {item.model}{item.personalizationCents > 0 ? " · Personalizada" : ""}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">{item.quantity}</td>
                    <td className="px-3 py-3 text-right">{formatMoney(item.unitPriceCents, order.currency)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-ink-950">{formatMoney(item.lineTotalCents, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:justify-between">
            <div className="max-w-xs text-[10px] leading-5 text-zinc-500">
              <div className="font-semibold uppercase tracking-[0.14em] text-zinc-600">Pago</div>
              <p className="mt-1">
                {order.paymentProvider === "stripe" ? "Stripe · tarjeta" : "Pago en modo de prueba"} · {STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}
                {order.paidAt ? ` · ${formatDate(order.paidAt)}` : ""}
              </p>
              <p className="mt-3">Operación sujeta al régimen general de IVA. Conserva esta factura para cualquier reclamación.</p>
              {isDemo && <p className="mt-3 rounded border border-amber-300 bg-amber-50 px-2 py-1.5 text-amber-800">Documento de demostración generado a partir de un pedido de prueba. No tiene validez fiscal.</p>}
            </div>
            <div className="w-full max-w-[260px] space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-600"><span>Subtotal</span><span>{formatMoney(order.subtotalCents, order.currency)}</span></div>
              {order.discountCents > 0 && <div className="flex justify-between text-zinc-600"><span>Descuento</span><span>−{formatMoney(order.discountCents, order.currency)}</span></div>}
              <div className="flex justify-between text-zinc-600"><span>Envío</span><span>{order.shippingCents === 0 ? "Gratis" : formatMoney(order.shippingCents, order.currency)}</span></div>
              <div className="flex justify-between text-zinc-600"><span>Base imponible</span><span>{formatMoney(taxable, order.currency)}</span></div>
              <div className="flex justify-between text-zinc-600"><span>IVA ({taxRate.toFixed(0)} %)</span><span>{formatMoney(order.taxCents, order.currency)}</span></div>
              <div className="mt-2 flex justify-between border-t border-zinc-300 pt-2 text-base font-bold text-ink-950"><span>Total</span><span>{formatMoney(order.totalCents, order.currency)}</span></div>
            </div>
          </div>
        </div>

        <footer className="border-t border-zinc-200 bg-zinc-50 px-8 py-4 text-center text-[9px] leading-4 text-zinc-500">
          {company.name} · NIF {company.taxId} · {company.email} · Pedido {order.orderNumber} · Documento generado automáticamente por KINETIK.
        </footer>
      </article>
    </div>
  );
}
