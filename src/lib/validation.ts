import { z } from "zod";
import { CATEGORY_KEYS } from "./constants";

export const emailSchema = z.string().trim().toLowerCase().email("Introduce un email válido").max(180);

export const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(128, "La contraseña es demasiado larga");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Introduce tu nombre").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Introduce tu contraseña").max(128),
});

const addressSchema = z.object({
  firstName: z.string().trim().min(1, "Nombre obligatorio").max(60),
  lastName: z.string().trim().min(1, "Apellidos obligatorios").max(60),
  line1: z.string().trim().min(4, "Dirección obligatoria").max(160),
  line2: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().min(2, "Ciudad obligatoria").max(80),
  postalCode: z.string().trim().min(3, "Código postal obligatorio").max(20),
  country: z.string().trim().length(2, "País obligatorio").toUpperCase(),
  state: z.string().trim().max(80).optional().default(""),
  phone: z.string().trim().min(6, "Teléfono obligatorio").max(30),
});

export const checkoutSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(2, "Nombre obligatorio").max(120),
  phone: z.string().trim().max(30).optional().default(""),
  shipping: addressSchema,
  notes: z.string().trim().max(600).optional().default(""),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().min(1).max(100),
        size: z.string().trim().min(1).max(10),
        color: z.string().trim().min(1).max(60),
        colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/),
        model: z.string().trim().min(1).max(60),
        personalized: z.boolean(),
        designId: z.string().max(80).optional(),
        design: z.unknown().optional(),
        printFiles: z.record(z.string(), z.string().max(500)).optional(),
      }),
    )
    .min(1, "El carrito está vacío")
    .max(50),
});

const optionalCents = z.coerce.number().int().min(0).max(10_000_000);

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Nombre obligatorio").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug obligatorio")
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Usa minúsculas, números y guiones"),
  description: z.string().trim().min(10, "Descripción demasiado corta").max(3000),
  category: z.enum(CATEGORY_KEYS as [string, ...string[]]),
  basePriceCents: optionalCents,
  costCents: optionalCents,
  compareAtCents: optionalCents.nullable().optional(),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  colors: z
    .array(z.object({ name: z.string().trim().min(1).max(40), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) }))
    .min(1, "Añade al menos un color")
    .max(12),
  sizes: z.array(z.string().trim().min(1).max(10)).min(1).max(12),
  models: z.array(z.string().trim().min(1).max(40)).min(1).max(8),
  features: z.array(z.string().trim().min(1).max(160)).max(12).default([]),
  badge: z.string().trim().max(30).optional().nullable(),
  customizable: z.boolean().default(true),
  active: z.boolean().default(true),
  featured: z.boolean().default(false),
  providerKey: z.string().trim().max(40).default("printful"),
  providerProductId: z.string().trim().max(80).optional().nullable(),
  providerVariants: z.record(z.string(), z.string().max(60)).optional().default({}),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

export const designInputSchema = z.object({
  productId: z.string().min(1),
  name: z.string().trim().min(1).max(80).default("Mi diseño"),
  design: z.unknown(),
  printFiles: z.record(z.string(), z.string().max(500)).optional().default({}),
});

export const adminOrderUpdateSchema = z.object({
  status: z.enum(["PENDING", "PAID", "IN_PRODUCTION", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]).optional(),
  notes: z.string().max(1000).optional(),
  trackingNumber: z.string().max(120).optional(),
  trackingUrl: z.string().url().max(500).optional().or(z.literal("")),
  carrier: z.string().max(80).optional(),
});

export function zodMessage(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(" · ");
}

export function safeJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
