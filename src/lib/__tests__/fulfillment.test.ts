import { createHmac } from "crypto";
import { afterEach, describe, expect, it } from "vitest";
import { resolveProviderVariantId, verifyPrintfulSignature } from "../fulfillment";

const originalSecret = process.env.PRINTFUL_WEBHOOK_SECRET;

afterEach(() => {
  if (originalSecret === undefined) delete process.env.PRINTFUL_WEBHOOK_SECRET;
  else process.env.PRINTFUL_WEBHOOK_SECRET = originalSecret;
});

describe("Printful variant mapping", () => {
  const variants = JSON.stringify({
    "Regular|M|Negro": "4012",
    "M|Blanco": "4013",
    "XL|Slim": "4014",
    S: "4015",
  });

  it("prefers the most specific model, size and color key", () => {
    expect(resolveProviderVariantId(variants, { model: "Regular", size: "M", color: "Negro" })).toBe("4012");
    expect(resolveProviderVariantId(variants, { model: "Slim", size: "M", color: "Blanco" })).toBe("4013");
    expect(resolveProviderVariantId(variants, { model: "Slim", size: "XL", color: "Negro" })).toBe("4014");
  });

  it("falls back to a size-only key and a single mapping", () => {
    expect(resolveProviderVariantId(variants, { model: "Regular", size: "S", color: "Azul" })).toBe("4015");
    expect(resolveProviderVariantId(JSON.stringify({ only: "9999" }), { model: "X", size: "L", color: "Rojo" })).toBe("9999");
  });

  it("returns null for missing or malformed mappings", () => {
    expect(resolveProviderVariantId("{}", { model: "Regular", size: "M", color: "Negro" })).toBeNull();
    expect(resolveProviderVariantId("not-json", { model: "Regular", size: "M", color: "Negro" })).toBeNull();
    expect(resolveProviderVariantId(JSON.stringify({ a: "1", b: "2" }), { model: "X", size: "M", color: "Y" })).toBeNull();
  });
});

describe("Printful webhook verification", () => {
  const body = JSON.stringify({ type: "package_shipped", created: 1700000000 });

  it("is open when no secret is configured", () => {
    delete process.env.PRINTFUL_WEBHOOK_SECRET;
    expect(verifyPrintfulSignature(body, null)).toBe(true);
  });

  it("accepts the shared URL secret used by Printful v1 webhooks", () => {
    process.env.PRINTFUL_WEBHOOK_SECRET = "super-secret";
    expect(verifyPrintfulSignature(body, null, "super-secret")).toBe(true);
    expect(verifyPrintfulSignature(body, null, "wrong")).toBe(false);
    expect(verifyPrintfulSignature(body, null, null)).toBe(false);
  });

  it("accepts hex and base64 HMAC signatures", () => {
    process.env.PRINTFUL_WEBHOOK_SECRET = "super-secret";
    const hex = createHmac("sha256", "super-secret").update(body).digest("hex");
    const base64 = createHmac("sha256", "super-secret").update(body).digest("base64");
    expect(verifyPrintfulSignature(body, hex)).toBe(true);
    expect(verifyPrintfulSignature(body, base64)).toBe(true);
    expect(verifyPrintfulSignature(body, hex.toUpperCase())).toBe(true);
    expect(verifyPrintfulSignature(body, "deadbeef")).toBe(false);
    expect(verifyPrintfulSignature(`${body} `, hex)).toBe(false);
  });
});
