import { describe, expect, it } from "vitest";
import { CATEGORY_KEYS } from "../constants";
import { PRINT_AREAS, VIEWS_BY_CATEGORY, garmentSvg, garmentUrl, normalizeHex, shade } from "../garments";

describe("garment rendering helpers", () => {
  it("normalizes colors and rejects injection attempts", () => {
    expect(normalizeHex("#c8ff3d")).toBe("#C8FF3D");
    expect(normalizeHex("c8ff3d")).toBe("#C8FF3D");
    expect(normalizeHex("#abc")).toBe("#AABBCC");
    expect(normalizeHex("", "#123456")).toBe("#123456");
    expect(normalizeHex("red;background:url(evil)", "#0B0F14")).toBe("#0B0F14");
    expect(normalizeHex("<script>alert(1)</script>", "#0B0F14")).toBe("#0B0F14");
  });

  it("lightens and darkens colors", () => {
    expect(shade("#000000", 50)).toBe("#808080");
    expect(shade("#FFFFFF", -50)).toBe("#808080");
    expect(shade("#0B0F14", 0)).toBe("#0B0F14");
  });

  it("builds a safe garment URL", () => {
    const url = garmentUrl("tshirt", "#f4f5f2", "back");
    expect(url).toContain("/api/garment?");
    expect(url).toContain("category=tshirt");
    expect(url).toContain("color=%23F4F5F2");
    expect(url).toContain("view=back");
  });

  it("defines a print area for every view offered by each category", () => {
    for (const category of CATEGORY_KEYS) {
      for (const view of VIEWS_BY_CATEGORY[category]) {
        const area = PRINT_AREAS[category]?.[view];
        expect(area, `${category}/${view}`).toBeDefined();
        expect(area!.left).toBeGreaterThanOrEqual(0);
        expect(area!.top).toBeGreaterThanOrEqual(0);
        expect(area!.width).toBeGreaterThan(0);
      }
    }
    expect(PRINT_AREAS.shorts.leftSleeve).toBeUndefined();
    expect(PRINT_AREAS.leggings.rightSleeve).toBeUndefined();
  });

  it("produces a self-contained SVG with the normalized garment color", () => {
    const svg = garmentSvg("tshirt", "#c8ff3d", "front");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("</svg>");
    expect(svg).toContain("#C8FF3D");
    expect(svg).not.toContain("<script");
    const fallback = garmentSvg("tshirt", '"><script>alert(1)</script>', "front");
    expect(fallback).not.toContain("<script");
    expect(fallback).toContain("#0B0F14");
  });
});
