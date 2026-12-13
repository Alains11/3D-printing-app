import { describe, expect, it } from "vitest";
import {
  fitsInPrinter,
  formatDimension,
  printers,
  standardPrinter,
} from "./printMath";

describe("formatDimension", () => {
  it("formats to one decimal place", () => {
    expect(formatDimension(12.34)).toBe("12.3");
    expect(formatDimension(100)).toBe("100.0");
  });

  it("clamps negative values to zero", () => {
    expect(formatDimension(-5)).toBe("0.0");
  });
});

describe("fitsInPrinter", () => {
  it("accepts a model within the standard build volume", () => {
    expect(fitsInPrinter({ x: 100, y: 100, z: 100 }, standardPrinter)).toBe(true);
  });

  it("accepts a model exactly at the limits", () => {
    expect(fitsInPrinter({ x: 220, y: 250, z: 220 }, standardPrinter)).toBe(true);
  });

  it("rejects a model exceeding any axis", () => {
    expect(fitsInPrinter({ x: 221, y: 100, z: 100 }, standardPrinter)).toBe(false);
    expect(fitsInPrinter({ x: 100, y: 251, z: 100 }, standardPrinter)).toBe(false);
    expect(fitsInPrinter({ x: 100, y: 100, z: 221 }, standardPrinter)).toBe(false);
  });
});

describe("printers", () => {
  it("defines standard, compact, and large profiles", () => {
    expect(Object.keys(printers).sort()).toEqual(["compact", "large", "standard"]);
    expect(printers.compact!.x).toBeLessThan(printers.standard!.x);
    expect(printers.large!.y).toBeGreaterThan(printers.standard!.y);
  });
});
