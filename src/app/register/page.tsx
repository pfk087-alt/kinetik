import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Crear cuenta" };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const session = await getSession();
  const { redirect: redirectParam } = await searchParams;
  const redirectTo = redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//") ? redirectParam : undefined;
  if (session) redirect(redirectTo ?? "/account");

  return (
    <AuthShell
      eyebrow="Únete a KINETIK"
      title="Crea tu cuenta."
      subtitle="Guarda tus diseños, repite pedidos y sigue la fabricación en tiempo real. Tarda menos de un minuto."
      footnote={
        <p>
          Al crear una cuenta aceptas las condiciones de uso y la política de privacidad. Solo usamos tus datos para
          gestionar pedidos y diseños. Nunca almacenamos datos bancarios.
        </p>
      }
    >
      <AuthForm mode="register" redirectTo={redirectTo} />
    </AuthShell>
  );
}
