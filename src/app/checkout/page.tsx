import type { Metadata } from "next";
import { getPricingConfig, smtpConfigured, stripeConfigured, testPaymentsAllowed } from "@/lib/settings";
import { getSessionWithUser } from "@/lib/auth";
import { CheckoutClient } from "@/components/checkout-client";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ cancelado?: string }> }) {
  const [pricing, session, params] = await Promise.all([getPricingConfig(), getSessionWithUser(), searchParams]);
  const stripeReady = stripeConfigured();
  return (
    <div className="container-x py-10 md:py-14">
      <div className="mb-8">
        <div className="eyebrow">Último paso</div>
        <h1 className="display mt-2 text-4xl text-white md:text-5xl">Finalizar pedido</h1>
        <p className="mt-2 text-xs text-zinc-500">Pago seguro · Fabricación bajo demanda · Envío con seguimiento</p>
      </div>
      <CheckoutClient
        pricing={pricing}
        user={session ? { name: session.name, email: session.email } : null}
        testMode={!stripeReady && testPaymentsAllowed()}
        stripeReady={stripeReady}
        emailReady={smtpConfigured()}
        cancelled={params.cancelado === "1"}
      />
    </div>
  );
}
