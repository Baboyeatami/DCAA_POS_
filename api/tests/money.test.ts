import { describe, expect, it } from "vitest";
import {
  calculateLineTotalCents,
  formatCents,
  parseMoneyToCents,
  parseQuantityToThousandths,
} from "../src/money.js";

describe("money helpers", () => {
  it("round-trips whole and fractional peso amounts", () => {
    expect(parseMoneyToCents("123.45")).toBe(12_345);
    expect(parseMoneyToCents("5")).toBe(500);
    expect(parseMoneyToCents("12.5000")).toBe(1_250);
    expect(formatCents(12_345)).toBe("123.45");
  });

  it("calculates decimal quantity using integer arithmetic", () => {
    expect(parseQuantityToThousandths("1.250")).toBe(1_250);
    expect(calculateLineTotalCents(1_000, 1_250)).toBe(1_250);
  });

  it("rejects unsupported precision", () => {
    expect(() => parseMoneyToCents("1.1234567")).toThrow();
    expect(() => parseQuantityToThousandths("0")).toThrow();
  });
});
