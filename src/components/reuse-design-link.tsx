"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { DesignDocument } from "@/lib/design";

/**
 * Abre el editor con un diseño ya guardado (cuenta o carrito) usando un
 * borrador temporal en sessionStorage. El editor lo consume una sola vez.
 */
export function ReuseDesignLink({
  productId,
  design,
  quantity = 1,
  className,
  children,
}: {
  productId: string;
  design: DesignDocument | null;
  quantity?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={`/design/${productId}`}
      onClick={() => {
        if (!design) return;
        try {
          sessionStorage.setItem(
            "kinetik:edit-draft",
            JSON.stringify({ createdAt: Date.now(), productId, design, quantity }),
          );
        } catch {
          // Sin sessionStorage se abre el editor vacío.
        }
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
