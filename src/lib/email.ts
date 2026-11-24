import nodemailer from "nodemailer";
import { prisma } from "./prisma";
import { smtpConfigured } from "./settings";
import { formatMoney } from "./pricing";
import type { Order, OrderItem } from "@prisma/client";

type OrderWithItems = Order & { items: OrderItem[] };

const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f4f4f2;font-family:Inter,Arial,sans-serif;color:#0b0f14;">
  <div style="max-width:640px;margin:0 auto;padding:32px 20px;">
    <div style="background:#0b0f14;border-radius:20px 20px 0 0;padding:24px 28px;color:#fff;">
      <div style="font-size:22px;font-weight:800;letter-spacing:6px;">KINETIK<span style="color:#c8ff3d;">.</span></div>
      <div style="font-size:12px;letter-spacing:2px;color:#8b95a3;margin-top:6px;text-transform:uppercase;">Custom sportswear</div>
    </div>
    <div style="background:#ffffff;padding:28px;border-radius:0 0 20px 20px;">
      <h1 style="font-size:24px;margin:0 0 16px;letter-spacing:-0.02em;">${escapeHtml(title)}</h1>
      ${body}
    </div>
    <p style="text-align:center;color:#8b95a3;font-size:12px;margin-top:24px;">KINETIK · Diseñado por ti. Fabricado bajo demanda. Enviado a todo el mundo.</p>
  </div>
</body></html>`;
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  orderId?: string;
}): Promise<{ status: "SENT" | "LOGGED" | "ERROR"; error?: string }> {
  let status: "SENT" | "LOGGED" | "ERROR" = "LOGGED";
  let error: string | undefined;

  if (smtpConfigured()) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || "KINETIK <pedidos@kinetik.local>",
        to: input.to,
        subject: input.subject,
        html: input.html,
      });
      status = "SENT";
    } catch (err) {
      status = "ERROR";
      error = err instanceof Error ? err.message.slice(0, 500) : "Error desconocido";
    }
  }

  try {
    await prisma.emailLog.create({
      data: {
        orderId: input.orderId,
        to: input.to,
        subject: input.subject,
        html: input.html,
        status,
        error,
      },
    });
  } catch (err) {
    console.error("No se pudo registrar el email:", err);
  }

  return { status, error };
}

function itemRows(order: OrderWithItems): string {
  return order.items
    .map(
      (item) => `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #ececec;font-size:14px;">
          <strong>${escapeHtml(item.name)}</strong><br>
          <span style="color:#6b7280;font-size:12px;">Talla ${escapeHtml(item.size)} · ${escapeHtml(item.color)} · ${escapeHtml(item.model)}${item.personalizationCents > 0 ? " · Personalizada" : ""}</span>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #ececec;text-align:center;font-size:14px;">×${item.quantity}</td>
        <td style="padding:12px 0;border-bottom:1px solid #ececec;text-align:right;font-size:14px;">${formatMoney(item.lineTotalCents, item.currency)}</td>
      </tr>`,
    )
    .join("");
}

export async function sendOrderConfirmation(order: OrderWithItems): Promise<void> {
  const link = `${appUrl()}/orders/${order.orderNumber}?token=${order.accessToken}`;
  const address = safeAddress(order.shippingAddress);
  const html = layout(
    `Pedido ${order.orderNumber} confirmado`,
    `<p style="color:#374151;line-height:1.6;">Hola ${escapeHtml(order.customerName)}, gracias por confiar en KINETIK. Hemos recibido tu pedido y ya está en cola de producción bajo demanda.</p>
     <div style="background:#f5f7ef;border:1px solid #dce8b8;border-radius:14px;padding:16px;margin:20px 0;">
       <div style="font-size:12px;text-transform:uppercase;letter-spacing:1.5px;color:#5f6b3d;">Número de pedido</div>
       <div style="font-size:20px;font-weight:700;margin-top:4px;">${order.orderNumber}</div>
     </div>
     <table style="width:100%;border-collapse:collapse;">${itemRows(order)}</table>
     <table style="width:100%;margin-top:16px;font-size:14px;">
       <tr><td style="color:#6b7280;padding:4px 0;">Subtotal</td><td style="text-align:right;">${formatMoney(order.subtotalCents, order.currency)}</td></tr>
       ${order.discountCents ? `<tr><td style="color:#6b7280;padding:4px 0;">Descuento</td><td style="text-align:right;">−${formatMoney(order.discountCents, order.currency)}</td></tr>` : ""}
       <tr><td style="color:#6b7280;padding:4px 0;">Envío</td><td style="text-align:right;">${order.shippingCents === 0 ? "Gratis" : formatMoney(order.shippingCents, order.currency)}</td></tr>
       <tr><td style="color:#6b7280;padding:4px 0;">IVA</td><td style="text-align:right;">${formatMoney(order.taxCents, order.currency)}</td></tr>
       <tr><td style="padding:10px 0 0;font-weight:700;font-size:16px;">Total</td><td style="text-align:right;padding:10px 0 0;font-weight:700;font-size:16px;">${formatMoney(order.totalCents, order.currency)}</td></tr>
     </table>
     <h2 style="font-size:16px;margin:24px 0 8px;">Entrega</h2>
     <p style="color:#374151;line-height:1.6;font-size:14px;">${escapeHtml(address.firstName)} ${escapeHtml(address.lastName)}<br>${escapeHtml(address.line1)}${address.line2 ? `<br>${escapeHtml(address.line2)}` : ""}<br>${escapeHtml(address.postalCode)} ${escapeHtml(address.city)}, ${escapeHtml(address.country)}</p>
     <a href="${link}" style="display:inline-block;background:#c8ff3d;color:#0b0f14;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;margin-top:24px;font-size:14px;">Seguir mi pedido</a>`,
  );
  await sendEmail({ to: order.email, subject: `Pedido ${order.orderNumber} confirmado · KINETIK`, html, orderId: order.id });
  const adminTo = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.SEED_ADMIN_EMAIL || "admin@kinetik.com";
  await sendEmail({
    to: adminTo,
    subject: `Nuevo pedido ${order.orderNumber} · ${formatMoney(order.totalCents, order.currency)}`,
    html: layout(
      "Nuevo pedido recibido",
      `<p style="color:#374151;">Entra al panel para revisar los archivos de producción y el estado de fabricación.</p>
       <table style="width:100%;border-collapse:collapse;">${itemRows(order)}</table>
       <a href="${appUrl()}/admin/orders/${order.id}" style="display:inline-block;background:#0b0f14;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;margin-top:20px;font-size:14px;">Abrir en el panel</a>`,
    ),
    orderId: order.id,
  });
}

export async function sendShippingNotification(order: OrderWithItems, tracking: { number?: string; url?: string; carrier?: string }): Promise<void> {
  const link = `${appUrl()}/orders/${order.orderNumber}?token=${order.accessToken}`;
  const html = layout(
    `Tu pedido ${order.orderNumber} está en camino`,
    `<p style="color:#374151;line-height:1.6;">Hola ${escapeHtml(order.customerName)}, tu pedido ya se ha fabricado y ha salido de nuestro centro de producción.</p>
     ${tracking.number ? `<div style="background:#f5f7ef;border-radius:14px;padding:16px;margin:20px 0;"><div style="font-size:12px;color:#5f6b3d;text-transform:uppercase;letter-spacing:1.5px;">Seguimiento${tracking.carrier ? ` · ${escapeHtml(tracking.carrier)}` : ""}</div><div style="font-size:18px;font-weight:700;margin-top:4px;">${escapeHtml(tracking.number)}</div></div>` : ""}
     <a href="${tracking.url || link}" style="display:inline-block;background:#c8ff3d;color:#0b0f14;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;margin-top:12px;font-size:14px;">Seguir el envío</a>`,
  );
  await sendEmail({ to: order.email, subject: `Tu pedido ${order.orderNumber} está en camino · KINETIK`, html, orderId: order.id });
}

function safeAddress(value: string): { firstName: string; lastName: string; line1: string; line2?: string; city: string; postalCode: string; country: string } {
  try {
    const parsed = JSON.parse(value);
    return {
      firstName: String(parsed.firstName ?? ""),
      lastName: String(parsed.lastName ?? ""),
      line1: String(parsed.line1 ?? ""),
      line2: parsed.line2 ? String(parsed.line2) : undefined,
      city: String(parsed.city ?? ""),
      postalCode: String(parsed.postalCode ?? ""),
      country: String(parsed.country ?? ""),
    };
  } catch {
    return { firstName: "", lastName: "", line1: "", city: "", postalCode: "", country: "" };
  }
}
