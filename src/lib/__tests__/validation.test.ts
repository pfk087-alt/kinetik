import { describe, expect, it } from "vitest";
import {
  adminOrderUpdateSchema,
  checkoutSchema,
  loginSchema,
  productInputSchema,
  registerSchema,
  safeJson,
  zodMessage,
} from "../validation";

const validItem = {
  productId: "product-1",
  quantity: 2,
  size: "M",
  color: "Negro",
  colorHex: "#0B0F14",
  model: "Regular",
  personalized: true,
};

const validAddress = {
  firstName: "Ada",
  lastName: "Lovelace",
  line1: "Calle Mayor 1",
  city: "Madrid",
  postalCode: "28001",
  country: "es",
  phone: "+34 600 000 000",
};

describe("validation schemas", () => {
  it("normalizes registration emails and rejects weak passwords", () => {
    const parsed = registerSchema.parse({ name: "Ada", email: "  ADA@Example.COM ", password: "longenough" });
    expect(parsed.email).toBe("ada@example.com");
    expect(registerSchema.safeParse({ name: "Ada", email: "ada@example.com", password: "short" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "not-an-email", password: "x" }).success).toBe(false);
  });

  it("accepts a complete checkout and fills optional fields", () => {
    const parsed = checkoutSchema.parse({
      email: "ada@example.com",
      name: "Ada Lovelace",
      shipping: validAddress,
      items: [validItem],
    });
    expect(parsed.shipping.country).toBe("ES");
    expect(parsed.shipping.line2).toBe("");
    expect(parsed.notes).toBe("");
    expect(parsed.items[0].quantity).toBe(2);
  });

  it("rejects invalid checkout data", () => {
    const base = { email: "ada@example.com", name: "Ada Lovelace", shipping: validAddress };
    expect(checkoutSchema.safeParse({ ...base, items: [] }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, items: [{ ...validItem, quantity: 0 }] }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, items: [{ ...validItem, colorHex: "black" }] }).success).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...base, shipping: { ...validAddress, country: "ESP" }, items: [validItem] }).success,
    ).toBe(false);
  });

  it("validates admin product input and applies documented defaults", () => {
    const product = productInputSchema.parse({
      name: "Apex Tee",
      slug: "apex-tee",
      description: "Camiseta técnica de entrenamiento.",
      category: "tshirt",
      basePriceCents: 2990,
      costCents: 1200,
      primaryColor: "#0B0F14",
      colors: [{ name: "Negro", hex: "#0B0F14" }],
      sizes: ["M"],
      models: ["Regular"],
    });
    expect(product.active).toBe(true);
    expect(product.customizable).toBe(true);
    expect(product.providerKey).toBe("printful");
    expect(product.features).toEqual([]);
    expect(productInputSchema.safeParse({ ...product, slug: "Apex Tee" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, category: "unknown" }).success).toBe(false);
  });

  it("allows an empty tracking URL but not arbitrary text", () => {
    expect(adminOrderUpdateSchema.safeParse({ trackingUrl: "" }).success).toBe(true);
    expect(adminOrderUpdateSchema.safeParse({ trackingUrl: "https://track.example/abc" }).success).toBe(true);
    expect(adminOrderUpdateSchema.safeParse({ trackingUrl: "not-a-url" }).success).toBe(false);
    expect(adminOrderUpdateSchema.safeParse({ status: "LOST" }).success).toBe(false);
  });

  it("joins validation messages and parses JSON safely", () => {
    const result = registerSchema.safeParse({ name: "", email: "bad", password: "x" });
    expect(result.success).toBe(false);
    const message = zodMessage(result.error!);
    expect(message.length).toBeGreaterThan(10);
    expect(safeJson('{"ok":true}', {})).toEqual({ ok: true });
    expect(safeJson("{broken", { fallback: true })).toEqual({ fallback: true });
    expect(safeJson(null, [])).toEqual([]);
  });
});
