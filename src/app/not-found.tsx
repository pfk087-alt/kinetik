import Link from "next/link";
import { ArrowLeft, Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[70vh] flex-col items-center justify-center py-20 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-2xl border border-volt/20 bg-volt/[0.06] text-volt">
        <Compass className="h-7 w-7" />
      </div>
      <div className="eyebrow mt-6">Error 404</div>
      <h1 className="display mt-3 text-4xl text-white md:text-5xl">Esta página no existe</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-zinc-500">
        Puede que el enlace haya cambiado o que la prenda ya no esté disponible. Vuelve a la tienda o abre el editor para
        crear algo nuevo.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary btn-sm">
          <Home className="h-3.5 w-3.5" /> Ir al inicio
        </Link>
        <Link href="/shop" className="btn-secondary btn-sm">
          <ArrowLeft className="h-3.5 w-3.5" /> Ver la tienda
        </Link>
      </div>
    </div>
  );
}
