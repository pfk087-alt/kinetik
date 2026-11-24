import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Iniciar sesión" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const session = await getSession();
  const { redirect: redirectParam } = await searchParams;
  const redirectTo = redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//") ? redirectParam : undefined;
  if (session) redirect(redirectTo ?? (session.role === "ADMIN" ? "/admin" : "/account"));

  return (
    <AuthShell
      eyebrow="Bienvenido de nuevo"
      title="Entra en tu estudio."
      subtitle="Accede para guardar diseños, seguir pedidos y gestionar tus equipaciones."
      footnote={
        process.env.NODE_ENV !== "production" ? (
          <div className="space-y-1">
            <p className="font-semibold text-zinc-300">Cuentas del entorno de desarrollo</p>
            <p>Cliente: <span className="font-mono text-zinc-300">demo@kinetik.com</span> / <span className="font-mono text-zinc-300">Demo1234!</span></p>
            <p>Admin: <span className="font-mono text-zinc-300">admin@kinetik.com</span> / <span className="font-mono text-zinc-300">Admin123!</span></p>
            <p className="text-zinc-600">Cambia estas credenciales antes de desplegar.</p>
          </div>
        ) : undefined
      }
    >
      <AuthForm mode="login" redirectTo={redirectTo} />
    </AuthShell>
  );
}
