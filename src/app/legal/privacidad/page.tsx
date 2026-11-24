import type { Metadata } from "next";
import { companyInfo } from "@/lib/company";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Qué datos recogemos, con qué finalidad, durante cuánto tiempo y cómo ejercer tus derechos.",
};

export default function PrivacyPage() {
  const company = companyInfo();
  return (
    <article className="space-y-8 text-sm leading-7 text-zinc-400">
      <header>
        <h1 className="display text-3xl text-white md:text-4xl">Política de privacidad</h1>
        <p className="mt-2 text-xs text-zinc-500">Última actualización: {new Date().getFullYear()}</p>
      </header>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">1. Responsable del tratamiento</h2>
        <p className="mt-2">
          {company.name}, NIF {company.taxId}, domicilio en {company.address}. Contacto de privacidad:{" "}
          <span className="text-zinc-200">{company.supportEmail}</span>.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">2. Datos que recogemos</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Datos de cuenta: nombre, email, contraseña cifrada y teléfono opcional.</li>
          <li>Datos de pedido: dirección de envío, productos, tallas, diseños y archivos que subes.</li>
          <li>Datos de pago: los gestiona Stripe. No almacenamos números de tarjeta ni códigos de seguridad.</li>
          <li>Datos técnicos: dirección IP, registros de seguridad y eventos de pedido para prevenir fraude.</li>
          <li>Comunicaciones: mensajes de soporte y emails transaccionales.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">3. Finalidades y base legal</h2>
        <p className="mt-2">
          Tratamos tus datos para ejecutar el contrato de compra, gestionar tu cuenta, producir y enviar los pedidos,
          atender reclamaciones y cumplir obligaciones legales y fiscales. También podemos tratar datos técnicos por
          interés legítimo en la seguridad de la tienda. No usamos tus datos para publicidad de terceros.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">4. Destinatarios</h2>
        <p className="mt-2">
          Compartimos únicamente lo necesario con proveedores que actúan como encargados del tratamiento: Stripe
          (pagos), Printful y proveedores de fabricación (producción y envío), servicios de almacenamiento S3-compatible
          (archivos de diseño) y proveedor de email transaccional. Estos proveedores pueden estar fuera del Espacio
          Económico Europeo; en tal caso se aplican garantías contractuales adecuadas.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">5. Conservación</h2>
        <p className="mt-2">
          Conservamos los datos de pedidos y facturación durante los plazos legales aplicables. Los archivos de diseño
          se guardan mientras sean necesarios para producir el pedido y atender garantías. Puedes solicitar su supresión
          cuando ya no sean necesarios.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">6. Cookies y almacenamiento local</h2>
        <p className="mt-2">
          La tienda usa cookies técnicas para mantener la sesión y el carrito. También usa almacenamiento local del
          navegador para recordar el carrito y borradores del editor. No usamos cookies publicitarias ni de seguimiento
          de terceros. Puedes borrar estos datos desde la configuración de tu navegador.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">7. Tus derechos</h2>
        <p className="mt-2">
          Puedes solicitar acceso, rectificación, supresión, limitación, portabilidad y oposición al tratamiento
          escribiendo a <span className="text-zinc-200">{company.supportEmail}</span>. También puedes reclamar ante la
          autoridad de protección de datos competente.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-semibold text-white">8. Seguridad</h2>
        <p className="mt-2">
          Aplicamos cifrado de contraseñas, sesiones firmadas, control de acceso por roles, validación de archivos y
          registros de auditoría. Ningún sistema es infalible; si detectas una vulnerabilidad, contáctanos de forma
          responsable.
        </p>
      </section>
    </article>
  );
}
