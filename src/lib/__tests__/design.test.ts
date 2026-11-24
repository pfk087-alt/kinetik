import { describe, expect, it } from "vitest";
import { countLayers, emptyDesignViews, hasDesign, normalizeDesignDocument } from "../design";

const validLayer = {
  id: "layer-1",
  type: "text",
  x: 10,
  y: 20,
  width: 200,
  height: 50,
  rotation: 0,
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
  text: "KINETIK",
  fill: "#FFFFFF",
};

describe("design document normalization", () => {
  it("returns null for invalid input", () => {
    expect(normalizeDesignDocument(null)).toBeNull();
    expect(normalizeDesignDocument("nope")).toBeNull();
    expect(normalizeDesignDocument({ category: "tshirt" })).toBeNull();
    expect(normalizeDesignDocument({ productId: "p1" })).toBeNull();
  });

  it("creates all four views even when the payload omits them", () => {
    const doc = normalizeDesignDocument({ productId: "p1", category: "tshirt" });
    expect(doc).not.toBeNull();
    expect(Object.keys(doc!.views)).toEqual(["front", "back", "leftSleeve", "rightSleeve"]);
    expect(doc!.views.front.layers).toEqual([]);
    expect(doc!.size).toBe("M");
    expect(doc!.garmentColor).toBe("#0B0F14");
  });

  it("keeps valid layers and drops unknown types", () => {
    const doc = normalizeDesignDocument({
      productId: "p1",
      category: "tshirt",
      views: {
        front: { layers: [validLayer, { ...validLayer, id: "evil", type: "script" }] },
      },
    });
    expect(doc!.views.front.layers).toHaveLength(1);
    expect(doc!.views.front.layers[0].text).toBe("KINETIK");
  });

  it("sanitizes oversized text and caps the layer count", () => {
    const layers = Array.from({ length: 80 }, (_, index) => ({
      ...validLayer,
      id: `layer-${index}`,
      text: "x".repeat(900),
    }));
    const doc = normalizeDesignDocument({
      productId: "p1",
      category: "tshirt",
      views: { front: { layers } },
    });
    expect(doc!.views.front.layers).toHaveLength(60);
    expect(doc!.views.front.layers[0].text).toHaveLength(400);
  });

  it("coerces malformed numeric values to safe defaults", () => {
    const doc = normalizeDesignDocument({
      productId: "p1",
      category: "tshirt",
      views: {
        back: {
          layers: [{ ...validLayer, x: "oops", width: 0, opacity: "bad", align: "justify" }],
        },
      },
    });
    const layer = doc!.views.back.layers[0];
    expect(layer.x).toBe(0);
    expect(layer.width).toBe(100);
    expect(layer.opacity).toBe(1);
    expect(layer.align).toBe("left");
    expect(layer.fontSize).toBe(36);
  });

  it("counts layers and detects empty designs", () => {
    const empty = normalizeDesignDocument({ productId: "p1", category: "tshirt" })!;
    expect(countLayers(empty)).toBe(0);
    expect(hasDesign(empty)).toBe(false);
    expect(hasDesign(null)).toBe(false);

    const withLayers = normalizeDesignDocument({
      productId: "p1",
      category: "tshirt",
      views: { front: { layers: [validLayer] } },
    })!;
    expect(countLayers(withLayers)).toBe(1);
    expect(hasDesign(withLayers)).toBe(true);
  });

  it("provides fresh empty view objects", () => {
    const first = emptyDesignViews();
    const second = emptyDesignViews();
    first.front.layers.push(validLayer as never);
    expect(second.front.layers).toHaveLength(0);
  });
});
