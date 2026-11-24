import type { Metadata } from "next";
import { getPricingConfig } from "@/lib/settings";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Nuevo producto · Admin" };
export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const pricing = await getPricingConfig();
  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">Catálogo</div>
        <h1 className="display mt-2 text-3xl text-white md:text-4xl">Nuevo producto</h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-zinc-500">
          Crea una nueva prenda o equipación. Define precios, costes, colores, tallas y la configuración de producción.
        </p>
      </header>
      <ProductForm mode="create" marginPercent={pricing.marginPercent} />
    </div>
  );
}
