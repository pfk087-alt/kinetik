import type { Metadata } from "next";
import { getFulfillmentSettings, getPricingConfig, printfulConfigured } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata: Metadata = { title: "Precios y márgenes · Admin" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [pricing, fulfillment] = await Promise.all([getPricingConfig(), getFulfillmentSettings()]);

  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">Configuración</div>
        <h1 className="display mt-2 text-3xl text-white md:text-4xl">Precios, márgenes y producción</h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
          Ajusta la economía del negocio sin tocar código. Los cambios se guardan en la base de datos y se aplican al instante en la tienda y el checkout.
        </p>
      </header>
      <SettingsForm
        initialPricing={pricing}
        initialFulfillment={fulfillment}
        printfulKeyConfigured={printfulConfigured()}
      />
    </div>
  );
}
