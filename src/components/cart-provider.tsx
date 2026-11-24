"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { CartItem } from "@/lib/design";

interface CartContextValue {
  items: CartItem[];
  hydrated: boolean;
  count: number;
  subtotalCents: number;
  addItem: (item: CartItem) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "kinetik_cart_v1";

function sanitizeItem(value: unknown): CartItem | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<CartItem>;
  if (!item.productId || !item.name || !item.unitPriceCents || !item.quantity) return null;
  return {
    key: String(item.key ?? `${item.productId}-${Math.random().toString(36).slice(2)}`),
    productId: item.productId,
    slug: String(item.slug ?? ""),
    name: String(item.name),
    category: item.category ?? "tshirt",
    imageColor: String(item.imageColor ?? "#0B0F14"),
    unitPriceCents: Number(item.unitPriceCents),
    quantity: Math.max(1, Math.min(100, Math.floor(Number(item.quantity)))),
    size: String(item.size ?? "M"),
    color: String(item.color ?? "Negro"),
    colorHex: String(item.colorHex ?? "#0B0F14"),
    model: String(item.model ?? "Regular"),
    personalized: Boolean(item.personalized),
    design: item.design ?? null,
    designId: item.designId,
    printFiles: item.printFiles,
    previewUrl: item.previewUrl,
    fromEditor: item.fromEditor,
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed.map(sanitizeItem).filter((item): item is CartItem => Boolean(item)));
        }
      }
    } catch {
      // Carrito corrupto: se ignora y empieza vacío.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Almacenamiento lleno o bloqueado: el carrito sigue funcionando en memoria.
    }
  }, [items, hydrated]);

  const addItem = useCallback((incoming: CartItem) => {
    setItems((current) => {
      if (!incoming.personalized) {
        const match = current.find(
          (item) =>
            item.productId === incoming.productId &&
            item.size === incoming.size &&
            item.color === incoming.color &&
            item.model === incoming.model &&
            !item.personalized,
        );
        if (match) {
          return current.map((item) =>
            item.key === match.key
              ? { ...item, quantity: Math.min(100, item.quantity + incoming.quantity) }
              : item,
          );
        }
      }
      return [...current, { ...incoming, key: incoming.key || `${incoming.productId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }];
    });
    toast.success("Añadido al carrito", { description: incoming.name });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    const safe = Math.max(1, Math.min(100, Math.floor(quantity || 1)));
    setItems((current) => current.map((item) => (item.key === key ? { ...item, quantity: safe } : item)));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      hydrated,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotalCents: items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
      addItem,
      updateQuantity,
      removeItem,
      clear,
    }),
    [items, hydrated, addItem, updateQuantity, removeItem, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart debe usarse dentro de CartProvider");
  return context;
}
