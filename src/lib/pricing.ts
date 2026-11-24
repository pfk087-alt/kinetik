import { LARGE_SIZES } from "./constants";

export type PricingMode = "catalog" | "cost_plus";

export interface VolumeDiscount {
  minQty: number;
  percent: number;
}

export interface PricingConfig {
  currency: string;
  pricingMode: PricingMode;
  marginPercent: number;
  customizationFeeCents: number;
  personalizationCostCents: number;
  sizeUpchargeCents: number;
  shippingCents: number;
  freeShippingThresholdCents: number;
  taxPercent: number;
  volumeDiscounts: VolumeDiscount[];
}

export const DEFAULT_PRICING: PricingConfig = {
  currency: "EUR",
  pricingMode: "catalog",
  marginPercent: 55,
  customizationFeeCents: 490,
  personalizationCostCents: 250,
  sizeUpchargeCents: 200,
  shippingCents: 495,
  freeShippingThresholdCents: 10000,
  taxPercent: 21,
  volumeDiscounts: [
    { minQty: 5, percent: 5 },
    { minQty: 10, percent: 10 },
    { minQty: 25, percent: 15 },
  ],
};

export interface QuoteLineInput {
  unitPriceCents: number;
  costCents: number;
  quantity: number;
  personalized: boolean;
  size: string;
}

export interface QuoteLineResult extends QuoteLineInput {
  basePriceCents: number;
  sizeUpchargeCents: number;
  personalizationCents: number;
  effectiveUnitPriceCents: number;
  lineTotalCents: number;
  lineCostCents: number;
}

export interface QuoteResult {
  lines: QuoteLineResult[];
  itemCount: number;
  subtotalCents: number;
  personalizationCents: number;
  sizeUpchargeCents: number;
  discountCents: number;
  discountPercent: number;
  shippingCents: number;
  freeShipping: boolean;
  taxCents: number;
  totalCents: number;
  costCents: number;
  grossMarginCents: number;
  grossMarginPercent: number;
  currency: string;
}

export function isLargeSize(size: string): boolean {
  return LARGE_SIZES.includes(size.toUpperCase());
}

export function suggestedRetailCents(costCents: number, priceConfig: PricingConfig): number {
  return Math.ceil(costCents * (1 + priceConfig.marginPercent / 100));
}

export function resolveBasePriceCents(
  product: { basePriceCents: number; costCents: number },
  priceConfig: PricingConfig,
): number {
  if (priceConfig.pricingMode === "cost_plus") {
    return suggestedRetailCents(product.costCents, priceConfig);
  }
  return product.basePriceCents;
}

function bestVolumeDiscount(quantity: number, discounts: VolumeDiscount[]): VolumeDiscount | null {
  return [...discounts]
    .filter((d) => d.minQty > 0 && quantity >= d.minQty)
    .sort((a, b) => b.percent - a.percent)[0] ?? null;
}

export function calculateQuote(inputs: QuoteLineInput[], priceConfig: PricingConfig = DEFAULT_PRICING): QuoteResult {
  const lines: QuoteLineResult[] = inputs.map((input) => {
    const quantity = Math.max(1, Math.floor(input.quantity));
    const basePriceCents = Math.max(0, Math.round(input.unitPriceCents));
    const sizeUpcharge = isLargeSize(input.size) ? priceConfig.sizeUpchargeCents : 0;
    const personalization = input.personalized ? priceConfig.customizationFeeCents : 0;
    const effectiveUnitPriceCents = basePriceCents + sizeUpcharge + personalization;
    const lineCostCents =
      (Math.max(0, Math.round(input.costCents)) +
        (input.personalized ? priceConfig.personalizationCostCents : 0)) *
      quantity;
    return {
      ...input,
      quantity,
      basePriceCents,
      sizeUpchargeCents: sizeUpcharge,
      personalizationCents: personalization,
      effectiveUnitPriceCents,
      lineTotalCents: effectiveUnitPriceCents * quantity,
      lineCostCents,
    };
  });

  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const personalizationCents = lines.reduce((sum, line) => sum + line.personalizationCents * line.quantity, 0);
  const sizeUpchargeCents = lines.reduce((sum, line) => sum + line.sizeUpchargeCents * line.quantity, 0);
  const costCents = lines.reduce((sum, line) => sum + line.lineCostCents, 0);

  const discount = bestVolumeDiscount(itemCount, priceConfig.volumeDiscounts);
  const discountPercent = discount?.percent ?? 0;
  const discountCents = Math.round((subtotalCents * discountPercent) / 100);
  const subtotalAfterDiscount = subtotalCents - discountCents;
  const freeShipping =
    priceConfig.freeShippingThresholdCents > 0 && subtotalAfterDiscount >= priceConfig.freeShippingThresholdCents;
  const shippingCents = itemCount === 0 ? 0 : freeShipping ? 0 : priceConfig.shippingCents;
  const taxableCents = subtotalAfterDiscount + shippingCents;
  const taxCents = Math.round((taxableCents * priceConfig.taxPercent) / 100);
  const totalCents = taxableCents + taxCents;
  const grossMarginCents = subtotalAfterDiscount - costCents;
  const grossMarginPercent = subtotalAfterDiscount > 0 ? (grossMarginCents / subtotalAfterDiscount) * 100 : 0;

  return {
    lines,
    itemCount,
    subtotalCents,
    personalizationCents,
    sizeUpchargeCents,
    discountCents,
    discountPercent,
    shippingCents,
    freeShipping,
    taxCents,
    totalCents,
    costCents,
    grossMarginCents,
    grossMarginPercent,
    currency: priceConfig.currency,
  };
}

export function computeUnitPrice(input: {
  product: { basePriceCents: number; costCents: number };
  personalized: boolean;
  size: string;
  priceConfig: PricingConfig;
}) {
  const basePriceCents = resolveBasePriceCents(input.product, input.priceConfig);
  const sizeUpchargeCents = isLargeSize(input.size) ? input.priceConfig.sizeUpchargeCents : 0;
  const personalizationCents = input.personalized ? input.priceConfig.customizationFeeCents : 0;
  return {
    basePriceCents,
    sizeUpchargeCents,
    personalizationCents,
    unitPriceCents: basePriceCents + sizeUpchargeCents + personalizationCents,
  };
}

export function calculateCartSummary(
  items: Array<{ unitPriceCents: number; quantity: number }>,
  priceConfig: PricingConfig = DEFAULT_PRICING,
): Pick<QuoteResult, "itemCount" | "subtotalCents" | "discountCents" | "discountPercent" | "shippingCents" | "freeShipping" | "taxCents" | "totalCents" | "currency"> {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalCents = items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
  const discount = bestVolumeDiscount(itemCount, priceConfig.volumeDiscounts);
  const discountPercent = discount?.percent ?? 0;
  const discountCents = Math.round((subtotalCents * discountPercent) / 100);
  const subtotalAfterDiscount = subtotalCents - discountCents;
  const freeShipping =
    priceConfig.freeShippingThresholdCents > 0 && subtotalAfterDiscount >= priceConfig.freeShippingThresholdCents;
  const shippingCents = itemCount === 0 ? 0 : freeShipping ? 0 : priceConfig.shippingCents;
  const taxCents = Math.round(((subtotalAfterDiscount + shippingCents) * priceConfig.taxPercent) / 100);
  return {
    itemCount,
    subtotalCents,
    discountCents,
    discountPercent,
    shippingCents,
    freeShipping,
    taxCents,
    totalCents: subtotalAfterDiscount + shippingCents + taxCents,
    currency: priceConfig.currency,
  };
}

export function formatMoney(cents: number, currency = "EUR", locale = "es-ES"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format((Number.isFinite(cents) ? cents : 0) / 100);
}

export function formatPercent(value: number): string {
  return `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(value)} %`;
}

export function parseMoneyToCents(value: string): number {
  const normalized = value.replace(/[^\d,.-]/g, "").replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
