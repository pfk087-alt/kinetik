import type { Metadata } from "next";
import { getPricingConfig } from "@/lib/settings";
import { CartClient } from "@/components/cart-client";

export const metadata: Metadata = { title: "Carrito" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const pricing = await getPricingConfig();
  return (
    <div className="container-x py-10 md:py-14">
      <div className="mb-8">
        <div className="eyebrow">Tu selección</div>
        <h1 className="display mt-2 text-4xl text-white md:text-5xl">Carrito</h1>
      </div>
      <CartClient pricing={pricing} />
    </div>
  );
}
