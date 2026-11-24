import type { Metadata } from "next";
import Link from "next/link";
import { companyInfo } from "@/lib/company";

export const metadata: Metadata = {
  title: "Envíos y devoluciones",
  description: "Plazos de producción, entrega, seguimiento, devoluciones y garantía de KINETIK.",
};

export default function ShippingReturnsPage() {
  const company = companyInfo();
  return (
    <article className="space-y-8 text-sm leading-7 text-zinc-400">
      <header>
        <h1 className="display text-3xl text-white md:text-4xl">Envíos y devoluciones</h1>
        <p className="mt-2 text-xs text-zinc-500">Última actualización: {new Date().getFullYear()}</p>
      </header>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">1. Producción bajo demanda</h2>
        <p className="mt-2">
          Cada prenda se fabrica después de confirmar el pago. El tiempo habitual de producción es de 2 a 5 días
          laborables. En campañas o pedidos de equipo puede ampliarse; te avisaremos si afecta a tu fecha de entrega.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">2. Plazos y costes de envío</h2>
        <p className="mt-2">
          El envío se calcula en el carrito antes de pagar. El envío es gratuito a partir del umbral indicado en la
          tienda. Los plazos estimados tras la producción son de 3 a 7 días laborables en Europa y de 7 a 15 días
          laborables para envíos internacionales, según el destino y la aduana.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">3. Seguimiento</h2>
        <p className="mt-2">
          Cuando el pedido sale de producción recibirás el número de seguimiento en tu cuenta y, si el email está
          configurado, por correo. También puedes consultar el estado en la página del pedido.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">4. Devoluciones y desistimiento</h2>
        <p className="mt-2">
          Las prendas personalizadas se fabrican conforme a tus especificaciones y quedan excluidas del derecho de
          desistimiento, salvo defecto de fabricación o error nuestro. Si el artículo sin personalizar no te convence,
          dispones de 14 días naturales desde la entrega para solicitar la devolución, siempre que esté sin usar y con
          su embalaje original.
        </p>
        <p className="mt-2">
          Para iniciar una devolución escribe a <span className="text-zinc-200">{company.supportEmail}</span> con tu
          número de pedido. Te indicaremos la dirección de devolución. Los gastos de devolución por cambio de opinión
          corren por cuenta del cliente; los derivados de un error o defecto los asumimos nosotros.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">5. Productos defectuosos o incorrectos</h2>
        <p className="mt-2">
          Revisa el pedido al recibirlo. Si hay un defecto, una talla equivocada o un diseño distinto al aprobado,
          envíanos fotos en un plazo de 14 días desde la entrega. Repondremos el artículo o reembolsaremos el importe,
          incluidos los gastos de envío, sin coste para ti.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">6. Reembolsos</h2>
        <p className="mt-2">
          Los reembolsos se realizan por el mismo medio de pago utilizado en la compra, una vez recibida y verificada la
          devolución o aceptada la incidencia. El plazo habitual es de 5 a 10 días laborables desde la aprobación.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">7. Contacto</h2>
        <p className="mt-2">
          Para cualquier duda sobre tu envío o devolución, escríbenos a{" "}
          <span className="text-zinc-200">{company.supportEmail}</span> o consulta el estado en{" "}
          <Link href="/account" className="text-volt hover:underline">
            tu cuenta
          </Link>
          .
        </p>
      </section>
    </article>
  );
}
