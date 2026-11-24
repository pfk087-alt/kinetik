import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CreditCard,
  Mail,
  Plug,
  Radar,
  ServerCog,
  Truck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  getFulfillmentSettings,
  printfulConfigured,
  s3Configured,
  smtpConfigured,
  stripeConfigured,
  testPaymentsAllowed,
} from "@/lib/settings";
import { formatDateTime } from "@/lib/utils";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/constants";
import { CopyField } from "@/components/admin/copy-field";

export const metadata: Metadata = { title: "Integraciones · Admin" };
export const dynamic = "force-dynamic";

function parsePayload(value: string): string {
  try {
    return JSON.stringify(JSON.parse(value), null, 2).slice(0, 2400);
  } catch {
    return value.slice(0, 2400);
  }
}

export default async function AdminIntegrationsPage() {
  const [fulfillment, webhooks, fulfillments, emailCount] = await Promise.all([
    getFulfillmentSettings(),
    prisma.webhookEvent.findMany({ orderBy: { processedAt: "desc" }, take: 12 }),
    prisma.fulfillment.findMany({ include: { order: { select: { id: true, orderNumber: true } } }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.emailLog.count(),
  ]);

  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const stripe = stripeConfigured();
  const printful = printfulConfigured();
  const s3 = s3Configured();
  const smtp = smtpConfigured();

  const services = [
    {
      icon: CreditCard,
      name: "Stripe",
      configured: stripe,
      description: "Cobros reales con tarjeta, Checkout alojado y webhooks de confirmación.",
      note: stripe ? "Clave secreta detectada. Los pagos reales están disponibles." : testPaymentsAllowed() ? "Modo de prueba: los pedidos se marcan como pagados sin cargo real." : "Pagos desactivados: no hay clave y el modo de prueba está bloqueado.",
      env: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
    },
    {
      icon: Truck,
      name: "Printful",
      configured: printful,
      description: "Impresión bajo demanda, envíos y seguimiento automático.",
      note: printful
        ? fulfillment.testMode
          ? "API conectada, pero el modo de pruebas de producción sigue activo."
          : "Producción real activada. Los pedidos pagados se envían a Printful."
        : "Modo de prueba: se simulan órdenes de producción y envíos.",
      env: ["PRINTFUL_API_KEY", "PRINTFUL_STORE_ID", "PRINTFUL_WEBHOOK_SECRET"],
    },
    {
      icon: Cloud,
      name: "Almacenamiento S3",
      configured: s3,
      description: "Guarda los PNG originales y de producción en un bucket compatible con S3.",
      note: s3 ? "Bucket configurado. Los nuevos archivos se suben a S3." : "Almacenamiento local en storage/uploads (válido para desarrollo).",
      env: ["S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_PUBLIC_URL"],
    },
    {
      icon: Mail,
      name: "SMTP / Email",
      configured: smtp,
      description: "Confirmaciones de pedido, avisos de envío y notificaciones al administrador.",
      note: smtp ? "SMTP configurado. Los emails se envían de verdad." : `Sin SMTP: ${emailCount} emails registrados en base de datos para inspección.`,
      env: ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "SMTP_FROM"],
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">Infraestructura</div>
        <h1 className="display mt-2 text-3xl text-white md:text-4xl">Integraciones</h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
          Estado real de los servicios externos, endpoints de webhook y guía de activación. Nada se simula de forma silenciosa: cada modo de prueba está identificado.
        </p>
      </header>

      {(testPaymentsAllowed() || fulfillment.testMode) && (
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <p className="text-xs font-semibold text-amber-200">La tienda está operativa en modo de pruebas</p>
              <p className="mt-1 text-[10px] leading-5 text-amber-100/60">
                Los pagos sin Stripe se marcan como pagados con la etiqueta «Pago test». La producción sin Printful crea órdenes simuladas y los emails sin SMTP se registran en base de datos.
                El flujo completo es funcional para validar la experiencia antes de activar servicios reales.
              </p>
            </div>
          </div>
        </div>
      )}

      <section className="grid gap-3 md:grid-cols-2">
        {services.map((service) => (
          <div key={service.name} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`grid h-10 w-10 place-items-center rounded-xl ${service.configured ? "bg-volt/[0.08] text-volt" : "bg-amber-400/[0.08] text-amber-300"}`}>
                  <service.icon className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-white">{service.name}</h2>
                  <p className="text-[10px] text-zinc-500">{service.description}</p>
                </div>
              </div>
              <span className={`badge shrink-0 ${service.configured ? "border-volt/25 bg-volt/[0.07] text-volt" : "border-amber-400/25 bg-amber-400/[0.07] text-amber-300"}`}>
                {service.configured ? "Configurado" : "Modo prueba"}
              </span>
            </div>
            <p className="mt-3 text-[10px] leading-5 text-zinc-400">{service.note}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {service.env.map((env) => <code key={env} className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[9px] text-zinc-500">{env}</code>)}
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <section className="panel">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><Radar className="h-4 w-4 text-volt" /> Endpoints de webhook</h2>
          <p className="mt-1 text-[11px] text-zinc-500">Configura estas URL en el panel de cada proveedor. En local puedes reenviar eventos con la CLI de Stripe o un túnel HTTPS.</p>

          <div className="mt-4 space-y-4">
            <div>
              <label className="label">Stripe · eventos de pago</label>
              <CopyField value={`${appUrl}/api/webhooks/stripe`} />
              <p className="mt-1 text-[9px] leading-4 text-zinc-600">Eventos recomendados: <code>checkout.session.completed</code>, <code>checkout.session.async_payment_succeeded</code>, <code>payment_intent.payment_failed</code>. Requiere <code>STRIPE_WEBHOOK_SECRET</code>.</p>
            </div>
            <div>
              <label className="label">Printful · producción y envíos</label>
              <CopyField value={`${appUrl}/api/webhooks/printful`} />
              <p className="mt-1 text-[9px] leading-4 text-zinc-600">Eventos: <code>package_shipped</code>, <code>order_failed</code>, <code>order_canceled</code>. Firma HMAC opcional mediante <code>PRINTFUL_WEBHOOK_SECRET</code>. La idempotencia se garantiza por <code>eventId</code> único.</p>
            </div>
            <div>
              <label className="label">URL pública de la aplicación</label>
              <CopyField value={appUrl} />
              <p className="mt-1 text-[9px] leading-4 text-zinc-600">Los archivos de impresión se envían a Printful como URL absolutas construidas con <code>APP_URL</code>.</p>
            </div>
          </div>
        </section>

        <section className="panel">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><ServerCog className="h-4 w-4 text-volt" /> Activación paso a paso</h2>
          <div className="mt-4 space-y-2">
            {[
              {
                title: "Stripe",
                steps: [
                  "Crea una cuenta y copia la clave secreta en STRIPE_SECRET_KEY.",
                  "Añade el endpoint /api/webhooks/stripe y copia el secreto en STRIPE_WEBHOOK_SECRET.",
                  "Reinicia la aplicación. El checkout usará Stripe Checkout alojado.",
                  "Haz una compra de prueba con la tarjeta 4242 4242 4242 4242.",
                ],
              },
              {
                title: "Printful",
                steps: [
                  "Genera una API key en Printful y configúrala en PRINTFUL_API_KEY.",
                  "Copia el ID de tienda en PRINTFUL_STORE_ID si usas varias.",
                  "Mapea providerVariants en cada producto con los sync_variant_id reales.",
                  "Pon PRINTFUL_TEST_MODE=\"false\" y desactiva el modo de pruebas en Precios.",
                  "Registra el webhook /api/webhooks/printful y define PRINTFUL_WEBHOOK_SECRET.",
                ],
              },
              {
                title: "S3 compatible",
                steps: [
                  "Configura S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY y S3_PUBLIC_URL.",
                  "Opcional: S3_ENDPOINT y S3_REGION para proveedores como R2, MinIO o Wasabi.",
                  "Los nuevos archivos se suben automáticamente; los antiguos permanecen en local.",
                ],
              },
              {
                title: "SMTP",
                steps: [
                  "Configura SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS y SMTP_FROM.",
                  "Las confirmaciones y avisos de envío se enviarán al cliente y al admin.",
                  "Sin SMTP, revisa la pestaña Emails para ver el HTML generado.",
                ],
              },
            ].map((group) => (
              <details key={group.title} className="group rounded-xl border border-white/[0.06] bg-white/[0.02]">
                <summary className="flex cursor-pointer items-center justify-between px-3.5 py-3 text-[11px] font-semibold text-white">
                  {group.title}
                  <span className="text-zinc-600 transition group-open:rotate-45">+</span>
                </summary>
                <ol className="space-y-1.5 px-4 pb-4 text-[10px] leading-5 text-zinc-500">
                  {group.steps.map((step, index) => (
                    <li key={step} className="flex gap-2"><span className="text-volt">{index + 1}.</span> {step}</li>
                  ))}
                </ol>
              </details>
            ))}
          </div>
          <p className="mt-3 text-[9px] leading-4 text-zinc-600">Los secretos nunca se muestran en el panel. Solo se indica si están presentes en el entorno.</p>
        </section>
      </div>

      <section className="panel">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Webhooks recibidos</h2>
            <p className="mt-1 text-[11px] text-zinc-500">Registro idempotente de eventos del proveedor. Cada ID se procesa una sola vez.</p>
          </div>
          <span className="badge border-white/10 bg-white/5 text-zinc-400">{webhooks.length} recientes</span>
        </div>
        <div className="table-wrap mt-4">
          <table className="admin-table min-w-[760px]">
            <thead><tr><th>Proveedor</th><th>Tipo</th><th>Event ID</th><th>Recibido</th><th>Payload</th></tr></thead>
            <tbody>
              {webhooks.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-xs text-zinc-500">Todavía no se ha recibido ningún webhook.</td></tr>}
              {webhooks.map((event) => (
                <tr key={event.id}>
                  <td><span className="badge border-white/10 bg-white/5 text-zinc-300">{event.provider}</span></td>
                  <td className="text-[11px] text-zinc-300">{event.eventType ?? "—"}</td>
                  <td className="max-w-[180px] truncate font-mono text-[9px] text-zinc-600">{event.eventId}</td>
                  <td className="text-[11px] text-zinc-500">{formatDateTime(event.processedAt)}</td>
                  <td>
                    <details>
                      <summary className="cursor-pointer text-[10px] text-volt">Ver JSON</summary>
                      <pre className="mt-2 max-h-64 max-w-[520px] overflow-auto rounded-lg bg-black/40 p-3 text-[9px] leading-4 text-zinc-400">{parsePayload(event.payload)}</pre>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><Plug className="h-4 w-4 text-volt" /> Órdenes de producción recientes</h2>
          <Link href="/admin/orders" className="text-[10px] text-zinc-400 hover:text-volt">Ver pedidos</Link>
        </div>
        <div className="table-wrap mt-4">
          <table className="admin-table min-w-[700px]">
            <thead><tr><th>Pedido</th><th>Proveedor</th><th>ID externo</th><th>Modo</th><th>Estado</th><th>Creada</th></tr></thead>
            <tbody>
              {fulfillments.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-xs text-zinc-500">Sin órdenes de producción todavía.</td></tr>}
              {fulfillments.map((item) => (
                <tr key={item.id}>
                  <td><Link href={`/admin/orders/${item.order.id}`} className="text-xs font-semibold text-white hover:text-volt">{item.order.orderNumber}</Link></td>
                  <td className="text-[11px] text-zinc-400">{item.provider}</td>
                  <td className="max-w-[160px] truncate font-mono text-[9px] text-zinc-600">{item.externalId}</td>
                  <td><span className={`badge ${item.mode === "test" ? "border-amber-400/25 bg-amber-400/[0.07] text-amber-300" : "border-volt/25 bg-volt/[0.07] text-volt"}`}>{item.mode === "test" ? "Prueba" : "Real"}</span></td>
                  <td><span className={`badge ${STATUS_STYLES[item.status] ?? "border-white/10 bg-white/5 text-zinc-400"}`}>{STATUS_LABELS[item.status] ?? item.status}</span></td>
                  <td className="text-[11px] text-zinc-500">{formatDateTime(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <div className="flex items-start gap-3">
          {stripe && printful && s3 && smtp ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-volt" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          )}
          <div>
            <h2 className="text-xs font-semibold text-white">Checklist de producción</h2>
            <p className="mt-1 text-[10px] leading-5 text-zinc-500">
              Antes de lanzar: define <code className="text-zinc-400">AUTH_SECRET</code> (32+ caracteres), <code className="text-zinc-400">APP_URL</code> con HTTPS,
              migra a PostgreSQL, configura un bucket S3 y verifica que cada producto tenga sus variantes de Printful.
              Revisa la guía completa del proyecto en el README.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
