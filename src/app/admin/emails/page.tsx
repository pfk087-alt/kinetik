import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Mail, Search, Send } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { smtpConfigured } from "@/lib/settings";
import { formatDateTime } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Emails · Admin" };
export const dynamic = "force-dynamic";

const statusStyles: Record<string, string> = {
  SENT: "border-volt/25 bg-volt/[0.07] text-volt",
  LOGGED: "border-amber-400/25 bg-amber-400/[0.07] text-amber-300",
  ERROR: "border-red-500/25 bg-red-500/[0.07] text-red-300",
};

export default async function AdminEmailsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q = "", status = "all" } = await searchParams;
  const term = q.trim();

  const [emails, grouped, total] = await Promise.all([
    prisma.emailLog.findMany({
      where: {
        ...(status !== "all" ? { status } : {}),
        ...(term ? { OR: [{ to: { contains: term } }, { subject: { contains: term } }] } : {}),
      },
      include: { order: { select: { id: true, orderNumber: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.emailLog.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.emailLog.count(),
  ]);

  const countFor = (key: string) => grouped.find((entry) => entry.status === key)?._count._all ?? 0;
  const smtp = smtpConfigured();

  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">Comunicación</div>
        <h1 className="display mt-2 text-3xl text-white md:text-4xl">Registro de emails</h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
          Todos los emails generados por la tienda. Sin SMTP se registran aquí para que puedas inspeccionar el HTML exacto que recibiría el cliente.
        </p>
      </header>

      <div className={`rounded-2xl border p-4 ${smtp ? "border-volt/20 bg-volt/[0.04]" : "border-amber-400/20 bg-amber-400/[0.04]"}`}>
        <div className="flex items-start gap-3">
          {smtp ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-volt" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />}
          <div>
            <p className={`text-xs font-semibold ${smtp ? "text-volt" : "text-amber-200"}`}>{smtp ? "SMTP configurado" : "SMTP no configurado · modo registro"}</p>
            <p className={`mt-1 text-[10px] leading-5 ${smtp ? "text-volt/70" : "text-amber-100/60"}`}>
              {smtp
                ? "Las confirmaciones de pedido y los avisos de envío se envían por correo electrónico real."
                : "Los emails se guardan en la base de datos con su HTML completo. Configura SMTP_HOST, SMTP_USER y SMTP_PASS en .env para activar el envío real."}
            </p>
          </div>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Mail, label: "Emails totales", value: total, note: "Generados por la tienda" },
          { icon: Send, label: "Enviados", value: countFor("SENT"), note: "Entregados al SMTP" },
          { icon: Mail, label: "Registrados", value: countFor("LOGGED"), note: "Sin SMTP configurado" },
          { icon: AlertTriangle, label: "Con error", value: countFor("ERROR"), note: "Revisar configuración" },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4 p-5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-volt/[0.08] text-volt"><stat.icon className="h-4 w-4" /></div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{stat.label}</div>
              <div className="display text-xl font-semibold text-white">{stat.value}</div>
              <div className="text-[10px] text-zinc-600">{stat.note}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <form action="/admin/emails" className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input name="q" defaultValue={q} placeholder="Buscar por destinatario o asunto…" className="input py-2.5 pl-9 text-xs" />
          </div>
          <select name="status" defaultValue={status} className="select py-2.5 text-xs sm:max-w-[180px]">
            <option value="all">Todos los estados</option>
            <option value="SENT">Enviados</option>
            <option value="LOGGED">Registrados</option>
            <option value="ERROR">Con error</option>
          </select>
          <button type="submit" className="btn-secondary btn-sm">Filtrar</button>
        </form>

        <div className="mt-4 space-y-2">
          {emails.length === 0 && <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center text-xs text-zinc-500">No hay emails que coincidan.</div>}
          {emails.map((email) => (
            <details key={email.id} className="group rounded-xl border border-white/[0.07] bg-white/[0.02]">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-zinc-400"><Mail className="h-3.5 w-3.5" /></div>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-semibold text-white">{email.subject}</div>
                    <div className="truncate text-[9px] text-zinc-500">{email.to} · {formatDateTime(email.createdAt)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {email.order && <Link href={`/admin/orders/${email.order.id}`} className="text-[9px] text-zinc-400 hover:text-volt">{email.order.orderNumber}</Link>}
                  <span className={`badge ${statusStyles[email.status] ?? "border-white/10 bg-white/5 text-zinc-400"}`}>{STATUS_LABELS[email.status] ?? email.status}</span>
                </div>
              </summary>
              <div className="border-t border-white/[0.06] p-4">
                {email.error && <p className="mb-3 rounded-lg border border-red-500/20 bg-red-500/[0.05] px-3 py-2 text-[10px] text-red-300">Error: {email.error}</p>}
                <iframe
                  title={`Email ${email.id}`}
                  srcDoc={email.html}
                  sandbox=""
                  className="h-[380px] w-full rounded-xl border border-white/10 bg-white"
                />
              </div>
            </details>
          ))}
        </div>
        <p className="mt-3 text-[10px] text-zinc-600">Mostrando {emails.length} emails · máximo 50. La vista previa se muestra en un iframe aislado sin scripts.</p>
      </section>
    </div>
  );
}
