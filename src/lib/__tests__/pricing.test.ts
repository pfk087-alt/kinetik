import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRICING,
  calculateCartSummary,
  calculateQuote,
  computeUnitPrice,
  isLargeSize,
  suggestedRetailCents,
} from "../pricing";

const config = DEFAULT_PRICING;

describe("pricing engine", () => {
  it("detects large sizes", () => {
    expect(isLargeSize("2XL")).toBe(true);
    expect(isLargeSize("3xl")).toBe(true);
    expect(isLargeSize("XL")).toBe(false);
    expect(isLargeSize("M")).toBe(false);
  });

  it("builds the unit price from base, size and personalization", () => {
    const result = computeUnitPrice({
      product: { basePriceCents: 2990, costCents: 1200 },
      personalized: true,
      size: "3XL",
      priceConfig: config,
    });
    expect(result.basePriceCents).toBe(2990);
    expect(result.sizeUpchargeCents).toBe(200);
    expect(result.personalizationCents).toBe(490);
    expect(result.unitPriceCents).toBe(3680);
  });

  it("prices a catalog product with shipping and tax", () => {
    const quote = calculateQuote(
      [{ unitPriceCents: 2990, costCents: 1200, quantity: 1, personalized: true, size: "M" }],
      config,
    );
    expect(quote.subtotalCents).toBe(3480);
    expect(quote.discountCents).toBe(0);
    expect(quote.shippingCents).toBe(495);
    expect(quote.freeShipping).toBe(false);
    expect(quote.taxCents).toBe(835);
    expect(quote.totalCents).toBe(4810);
    expect(quote.costCents).toBe(1450);
    expect(quote.grossMarginCents).toBe(3480 - 1450);
  });

  it("applies the 5 % volume discount and free shipping from 5 units", () => {
    const quote = calculateQuote(
      [{ unitPriceCents: 2990, costCents: 1200, quantity: 5, personalized: true, size: "M" }],
      config,
    );
    expect(quote.subtotalCents).toBe(17400);
    expect(quote.discountPercent).toBe(5);
    expect(quote.discountCents).toBe(870);
    expect(quote.shippingCents).toBe(0);
    expect(quote.freeShipping).toBe(true);
    expect(quote.taxCents).toBe(3471);
    expect(quote.totalCents).toBe(20001);
  });

  it("uses only the best applicable volume tier", () => {
    const atTen = calculateQuote(
      [{ unitPriceCents: 1000, costCents: 400, quantity: 10, personalized: false, size: "M" }],
      config,
    );
    expect(atTen.discountPercent).toBe(10);
    expect(atTen.discountCents).toBe(1000);

    const atTwentyFive = calculateQuote(
      [{ unitPriceCents: 1000, costCents: 400, quantity: 25, personalized: false, size: "M" }],
      config,
    );
    expect(atTwentyFive.discountPercent).toBe(15);
    expect(atTwentyFive.discountCents).toBe(3750);
  });

  it("counts units across lines for the volume tier", () => {
    const summary = calculateCartSummary(
      [
        { unitPriceCents: 2990, quantity: 3 },
        { unitPriceCents: 4490, quantity: 3 },
      ],
      config,
    );
    expect(summary.itemCount).toBe(6);
    expect(summary.discountPercent).toBe(5);
    expect(summary.subtotalCents).toBe(3 * 2990 + 3 * 4490);
    expect(summary.discountCents).toBe(Math.round(summary.subtotalCents * 0.05));
  });

  it("matches the quote totals with the cart summary", () => {
    const items = [
      { unitPriceCents: 2990, costCents: 1200, quantity: 3, personalized: true, size: "L" as const },
      { unitPriceCents: 4490, costCents: 2100, quantity: 3, personalized: false, size: "XL" as const },
    ];
    const quote = calculateQuote(items, config);
    // Cart items persist the effective unit price (base + size + personalization).
    const summary = calculateCartSummary(
      quote.lines.map((line) => ({ unitPriceCents: line.effectiveUnitPriceCents, quantity: line.quantity })),
      config,
    );
    expect(summary.subtotalCents).toBe(quote.subtotalCents);
    expect(summary.discountCents).toBe(quote.discountCents);
    expect(summary.shippingCents).toBe(quote.shippingCents);
    expect(summary.taxCents).toBe(quote.taxCents);
    expect(summary.totalCents).toBe(quote.totalCents);
  });

  it("handles an empty cart without shipping or discounts", () => {
    const summary = calculateCartSummary([], config);
    expect(summary.itemCount).toBe(0);
    expect(summary.subtotalCents).toBe(0);
    expect(summary.shippingCents).toBe(0);
    expect(summary.taxCents).toBe(0);
    expect(summary.totalCents).toBe(0);
    expect(summary.currency).toBe("EUR");
  });

  it("recalculates catalog prices in cost-plus mode", () => {
    expect(suggestedRetailCents(1200, config)).toBe(1860);
    const costPlus = calculateQuote(
      [{ unitPriceCents: 1200, costCents: 1200, quantity: 1, personalized: false, size: "M" }],
      { ...config, pricingMode: "cost_plus" },
    );
    // unitPriceCents is already authoritative here; the mode is resolved before the quote.
    expect(costPlus.lines[0].basePriceCents).toBe(1200);
  });

  it("rounds quantities up to whole units and guards negatives", () => {
    const quote = calculateQuote(
      [{ unitPriceCents: 2990, costCents: 1200, quantity: -3, personalized: false, size: "M" }],
      config,
    );
    expect(quote.itemCount).toBe(1);
    expect(quote.subtotalCents).toBe(2990);
  });
});
