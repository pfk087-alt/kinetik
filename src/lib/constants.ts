export const CATEGORIES = [
  {
    key: "tshirt",
    label: "Camisetas deportivas",
    short: "Camisetas",
    description: "Tejido técnico ligero, transpirable y listo para tu diseño.",
  },
  {
    key: "compression",
    label: "Camisetas de compresión",
    short: "Compresión",
    description: "Segunda piel de alto rendimiento con recuperación muscular.",
  },
  {
    key: "hoodie",
    label: "Sudaderas",
    short: "Sudaderas",
    description: "Felpa premium para calentar antes y después del entreno.",
  },
  {
    key: "shorts",
    label: "Pantalones cortos",
    short: "Shorts",
    description: "Movilidad total, bolsillos funcionales y tejido de secado rápido.",
  },
  {
    key: "leggings",
    label: "Leggings",
    short: "Leggings",
    description: "Compresión suave, cintura alta y libertad absoluta de movimiento.",
  },
  {
    key: "training",
    label: "Ropa de entrenamiento",
    short: "Training",
    description: "Capas técnicas para entrenar a cualquier intensidad.",
  },
  {
    key: "kit",
    label: "Equipaciones deportivas",
    short: "Equipaciones",
    description: "Equipaciones completas para clubes y equipos profesionales.",
  },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];

export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key) as CategoryKey[];

export type GarmentView = "front" | "back" | "leftSleeve" | "rightSleeve";
export type PrintView = "front" | "back" | "leftSleeve" | "rightSleeve";

export const VIEW_LABELS: Record<GarmentView, string> = {
  front: "Delantera",
  back: "Trasera",
  leftSleeve: "Manga izq.",
  rightSleeve: "Manga der.",
};

export const ALL_VIEWS: GarmentView[] = ["front", "back", "leftSleeve", "rightSleeve"];
export const TORSO_VIEWS: GarmentView[] = ["front", "back"];
export const SLEEVE_VIEWS: GarmentView[] = ["leftSleeve", "rightSleeve"];

export const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;

export const PALETTE = [
  { name: "Negro", hex: "#0B0F14" },
  { name: "Blanco", hex: "#F4F5F2" },
  { name: "Gris niebla", hex: "#9CA3AF" },
  { name: "Volt", hex: "#C8FF3D" },
  { name: "Naranja", hex: "#FF5A1F" },
  { name: "Azul marino", hex: "#12233F" },
  { name: "Rojo", hex: "#B91C1C" },
  { name: "Verde bosque", hex: "#14532D" },
] as const;

export const MODELS = ["Regular", "Slim", "Oversize", "Pro Fit"] as const;

export const PERSONALIZATION_TYPES = [
  { key: "none", label: "Sin personalizar", description: "Prenda base del catálogo." },
  { key: "print", label: "Diseño personalizado", description: "Abre el editor y coloca tu diseño." },
] as const;

export const ORDER_STATUSES = [
  "PENDING",
  "PAID",
  "IN_PRODUCTION",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente de pago",
  PAID: "Pagado",
  IN_PRODUCTION: "En fabricación",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
  REFUNDED: "Reembolsado",
  UNPAID: "No pagado",
  FAILED: "Fallido",
  IN_PROGRESS: "En producción",
  DRAFT: "Borrador",
  ORDERED: "Pedido",
  ARCHIVED: "Archivado",
  LOGGED: "Registrado (SMTP no configurado)",
  SENT: "Enviado",
  ERROR: "Error",
};

export const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-400/10 text-amber-300 border-amber-400/25",
  PAID: "bg-volt/10 text-volt border-volt/30",
  IN_PRODUCTION: "bg-sky-400/10 text-sky-300 border-sky-400/25",
  SHIPPED: "bg-indigo-400/10 text-indigo-300 border-indigo-400/25",
  DELIVERED: "bg-emerald-400/10 text-emerald-300 border-emerald-400/25",
  CANCELLED: "bg-white/5 text-zinc-400 border-white/10",
  REFUNDED: "bg-white/5 text-zinc-400 border-white/10",
  IN_PROGRESS: "bg-sky-400/10 text-sky-300 border-sky-400/25",
  FAILED: "bg-red-500/10 text-red-300 border-red-500/25",
};

export const COUNTRY_OPTIONS = [
  { code: "ES", name: "España" },
  { code: "FR", name: "Francia" },
  { code: "PT", name: "Portugal" },
  { code: "IT", name: "Italia" },
  { code: "DE", name: "Alemania" },
  { code: "NL", name: "Países Bajos" },
  { code: "BE", name: "Bélgica" },
  { code: "IE", name: "Irlanda" },
  { code: "AT", name: "Austria" },
  { code: "SE", name: "Suecia" },
  { code: "DK", name: "Dinamarca" },
  { code: "FI", name: "Finlandia" },
  { code: "GB", name: "Reino Unido" },
  { code: "US", name: "Estados Unidos" },
  { code: "CA", name: "Canadá" },
  { code: "MX", name: "México" },
  { code: "AR", name: "Argentina" },
  { code: "CL", name: "Chile" },
  { code: "CO", name: "Colombia" },
  { code: "AU", name: "Australia" },
  { code: "JP", name: "Japón" },
] as const;

export const LARGE_SIZES = ["2XL", "3XL"];
