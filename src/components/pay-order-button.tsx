"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";

/**
 * Reanuda el pago de un pedido pendiente. El backend decide si redirige a
 * Stripe o al pago simulado, sin crear un pedido nuevo.
 */
export function PayOrderButton({
  orderNumber,
  token,
  className = "btn-primary w-full",
  label = "Completar pago",
}: {
  orderNumber: string;
  token?: string | null;
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token ?? undefined }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "No se pudo iniciar el pago.");
      }
      if (typeof data.paymentUrl === "string" && data.paymentUrl.startsWith("http")) {
        window.location.href = data.paymentUrl;
        return;
      }
      if (typeof data.paymentUrl === "string") {
        router.push(data.paymentUrl);
        return;
      }
      throw new Error("La pasarela no devolvió una URL de pago.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se pudo iniciar el pago.";
      setError(message);
      toast.error(message);
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={pay} disabled={loading} className={className}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
        {loading ? "Abriendo pago…" : label}
      </button>
      {error && <p className="text-[10px] leading-4 text-red-300">{error}</p>}
    </div>
  );
}
