import type { Metadata } from "next";
import { companyInfo } from "@/lib/company";

export const metadata: Metadata = {
  title: "Términos de compra",
  description: "Condiciones de compra, precios, pagos, personalización y garantías de KINETIK.",
};

export default function TermsPage() {
  const company = companyInfo();
  return (
    <article className="space-y-8 text-sm leading-7 text-zinc-400">
      <header>
        <h1 className="display text-3xl text-white md:text-4xl">Términos de compra</h1>
        <p className="mt-2 text-xs text-zinc-500">Última actualización: {new Date().getFullYear()}</p>
      </header>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">1. Identificación</h2>
        <p className="mt-2">
          La tienda es operada por {company.name}, con NIF {company.taxId} y domicilio en {company.address}. Puedes
          contactar con nosotros en <span className="text-zinc-200">{company.supportEmail}</span>.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">2. Productos y personalización</h2>
        <p className="mt-2">
          Todos los artículos se fabrican bajo demanda. Las prendas personalizadas se producen a partir del diseño que
          envías: eres responsable de contar con los derechos de uso de los logos, imágenes y textos que subas. Nos
          reservamos el derecho a rechazar pedidos con contenido ilícito, ofensivo o que vulnere derechos de terceros.
        </p>
        <p className="mt-2">
          Las previsualizaciones son orientativas. Puede haber pequeñas variaciones de color entre pantallas, tejidos y
          lotes de producción, así como diferencias de posición de milímetros en la impresión.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">3. Precios e impuestos</h2>
        <p className="mt-2">
          Los precios del catálogo se muestran sin impuestos. El IVA aplicable, los gastos de envío y cualquier descuento
          por volumen se calculan y muestran antes de confirmar el pago. El importe final aparece en el resumen del
          carrito y en la confirmación del pedido.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">4. Pedido y pago</h2>
        <p className="mt-2">
          El pedido se considera confirmado cuando recibimos el pago. Los pagos con tarjeta se procesan a través de
          Stripe; no almacenamos datos de tarjeta en nuestros servidores. Si el pago no se completa, el pedido queda
          pendiente y puede reanudarse desde la página de seguimiento sin crear un pedido nuevo.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">5. Producción y entrega</h2>
        <p className="mt-2">
          Los plazos de producción y entrega son estimados y dependen del proveedor de fabricación y del destino. Te
          enviaremos el número de seguimiento cuando esté disponible. Los detalles están en la página de envíos y
          devoluciones.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">6. Derecho de desistimiento</h2>
        <p className="mt-2">
          Al tratarse de bienes confeccionados conforme a especificaciones del consumidor o claramente personalizados,
          el derecho de desistimiento no se aplica a las prendas personalizadas, salvo error de fabricación o producto
          defectuoso. Los artículos sin personalizar se rigen por la normativa general de consumo.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">7. Garantía y reclamaciones</h2>
        <p className="mt-2">
          Si recibes un artículo defectuoso, dañado o distinto al pedido, escríbenos en un plazo de 14 días desde la
          entrega con fotos del producto. Repondremos o reembolsaremos el artículo según corresponda. La garantía legal
          por conformidad se aplica conforme a la legislación vigente.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">8. Responsabilidad y ley aplicable</h2>
        <p className="mt-2">
          Nuestra responsabilidad se limita al importe del pedido, salvo dolo o negligencia grave. Estas condiciones se
          rigen por la legislación española y europea de consumo. Cualquier controversia se someterá a los juzgados del
          domicilio del consumidor.
        </p>
      </section>
    </article>
  );
}
