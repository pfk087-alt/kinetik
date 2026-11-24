import { prisma } from "./prisma";
import { DEFAULT_PRICING, type PricingConfig, type VolumeDiscount } from "./pricing";

export const PRICING_SETTING_KEY = "pricing";
export const FULFILLMENT_SETTING_KEY = "fulfillment";
export const STORE_SETTING_KEY = "store";

function asFiniteNumber(value: unknown, fallback: number): number {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
}

export function sanitizePricingConfig(input: unknown): PricingConfig {
  const raw = (input ?? {}) as Record<string, unknown>;
  const discounts = Array.isArray(raw.volumeDiscounts)
    ? (raw.volumeDiscounts as VolumeDiscount[])
        .filter((d) => d && Number.isFinite(Number(d.minQty)) && Number.isFinite(Number(d.percent)))
        .map((d) => ({
          minQty: Math.max(2, Math.min(1000, Math.floor(Number(d.minQty)))),
          percent: Math.max(0, Math.min(80, Number(d.percent))),
        }))
        .sort((a, b) => a.minQty - b.minQty)
        .slice(0, 10)
    : DEFAULT_PRICING.volumeDiscounts;

  return {
    currency: typeof raw.currency === "string" && /^[A-Z]{3}$/.test(raw.currency) ? raw.currency : DEFAULT_PRICING.currency,
    pricingMode: raw.pricingMode === "cost_plus" ? "cost_plus" : "catalog",
    marginPercent: Math.max(0, Math.min(500, asFiniteNumber(raw.marginPercent, DEFAULT_PRICING.marginPercent))),
    customizationFeeCents: Math.max(0, Math.round(asFiniteNumber(raw.customizationFeeCents, DEFAULT_PRICING.customizationFeeCents))),
    personalizationCostCents: Math.max(0, Math.round(asFiniteNumber(raw.personalizationCostCents, DEFAULT_PRICING.personalizationCostCents))),
    sizeUpchargeCents: Math.max(0, Math.round(asFiniteNumber(raw.sizeUpchargeCents, DEFAULT_PRICING.sizeUpchargeCents))),
    shippingCents: Math.max(0, Math.round(asFiniteNumber(raw.shippingCents, DEFAULT_PRICING.shippingCents))),
    freeShippingThresholdCents: Math.max(
      0,
      Math.round(asFiniteNumber(raw.freeShippingThresholdCents, DEFAULT_PRICING.freeShippingThresholdCents)),
    ),
    taxPercent: Math.max(0, Math.min(50, asFiniteNumber(raw.taxPercent, DEFAULT_PRICING.taxPercent))),
    volumeDiscounts: discounts,
  };
}

export async function getPricingConfig(): Promise<PricingConfig> {
  try {
    const setting = await prisma.setting.findUnique({ where: { key: PRICING_SETTING_KEY } });
    if (!setting) return DEFAULT_PRICING;
    return sanitizePricingConfig(JSON.parse(setting.value));
  } catch {
    return DEFAULT_PRICING;
  }
}

export async function savePricingConfig(input: unknown): Promise<PricingConfig> {
  const config = sanitizePricingConfig(input);
  await prisma.setting.upsert({
    where: { key: PRICING_SETTING_KEY },
    create: { key: PRICING_SETTING_KEY, value: JSON.stringify(config) },
    update: { value: JSON.stringify(config) },
  });
  return config;
}

export interface FulfillmentSettings {
  testMode: boolean;
  autoFulfill: boolean;
  provider: "printful";
}

export async function getFulfillmentSettings(): Promise<FulfillmentSettings> {
  const defaults: FulfillmentSettings = {
    testMode: process.env.PRINTFUL_TEST_MODE !== "false" || !process.env.PRINTFUL_API_KEY,
    autoFulfill: true,
    provider: "printful",
  };
  try {
    const setting = await prisma.setting.findUnique({ where: { key: FULFILLMENT_SETTING_KEY } });
    if (!setting) return defaults;
    const raw = JSON.parse(setting.value) as Partial<FulfillmentSettings>;
    return {
      ...defaults,
      ...raw,
      testMode: raw.testMode ?? defaults.testMode,
      autoFulfill: raw.autoFulfill ?? true,
      provider: "printful",
    };
  } catch {
    return defaults;
  }
}

export async function saveFulfillmentSettings(input: Partial<FulfillmentSettings>): Promise<FulfillmentSettings> {
  const current = await getFulfillmentSettings();
  const next: FulfillmentSettings = {
    testMode: typeof input.testMode === "boolean" ? input.testMode : current.testMode,
    autoFulfill: typeof input.autoFulfill === "boolean" ? input.autoFulfill : current.autoFulfill,
    provider: "printful",
  };
  await prisma.setting.upsert({
    where: { key: FULFILLMENT_SETTING_KEY },
    create: { key: FULFILLMENT_SETTING_KEY, value: JSON.stringify(next) },
    update: { value: JSON.stringify(next) },
  });
  return next;
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function printfulConfigured(): boolean {
  return Boolean(process.env.PRINTFUL_API_KEY);
}

export function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
}

export function s3Configured(): boolean {
  return Boolean(
    process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY &&
      process.env.S3_PUBLIC_URL,
  );
}

export function testPaymentsAllowed(): boolean {
  return !stripeConfigured() && process.env.ALLOW_TEST_PAYMENTS !== "false";
}
