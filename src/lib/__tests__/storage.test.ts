import { describe, expect, it } from "vitest";
import { isSafeSvg } from "../storage";

describe("SVG upload safety", () => {
  it("accepts simple logos, text and embedded raster data", () => {
    expect(isSafeSvg('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10z"/></svg>')).toBe(true);
    expect(isSafeSvg('<svg xmlns="http://www.w3.org/2000/svg"><image href="data:image/png;base64,AAAA"/></svg>')).toBe(true);
    expect(isSafeSvg('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><text>KINETIK</text></svg>')).toBe(true);
  });

  it("rejects scripts, event handlers and embedded HTML", () => {
    expect(isSafeSvg("<svg><script>alert(1)</script></svg>")).toBe(false);
    expect(isSafeSvg('<svg onload="alert(1)"/>')).toBe(false);
    expect(isSafeSvg('<svg/onload="alert(1)"/>')).toBe(false);
    expect(isSafeSvg('<svg><a xlink:href="javascript:alert(1)"><text>x</text></a></svg>')).toBe(false);
    expect(isSafeSvg('<svg><foreignObject><body xmlns="http://www.w3.org/1999/xhtml">x</body></foreignObject></svg>')).toBe(false);
    expect(isSafeSvg('<svg><image href="data:text/html;base64,AAAA"/></svg>')).toBe(false);
    expect(isSafeSvg('<svg><image href="data:image/svg+xml;base64,AAAA"/></svg>')).toBe(false);
  });

  it("decodes numeric entities before validating", () => {
    expect(isSafeSvg('<svg><a href="&#106;avascript:alert(1)"><text>x</text></a></svg>')).toBe(false);
    expect(isSafeSvg('<svg><a href="&#x6a;avascript:alert(1)"><text>x</text></a></svg>')).toBe(false);
    expect(isSafeSvg('<svg><text>&#75;INETIK</text></svg>')).toBe(true);
  });

  it("does not crash on out-of-range character entities", () => {
    expect(isSafeSvg('<svg><text>&#x110000;</text></svg>')).toBe(true);
    expect(isSafeSvg('<svg><text>&#999999999999999;</text></svg>')).toBe(true);
  });
});
