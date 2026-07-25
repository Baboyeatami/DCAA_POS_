import { describe, expect, it } from "vitest";

import {
  centsToMoneyInput,
  formatCents,
  isDecimalQuantity,
  lineTotalCents,
  moneyToCents,
  quantityToThousandths,
  sanitizeMoneyInput,
} from "./money";

describe("mobile currency and quantity helpers", () => {
  it("uses integer cents for cash", () => {
    expect(moneyToCents("100.25")).toBe(10_025);
    expect(formatCents(10_025)).toBe("100.25");
    expect(moneyToCents("12.999")).toBeNull();
    expect(centsToMoneyInput(10_025)).toBe("100.25");
    expect(sanitizeMoneyInput("₱ 1,250.999")).toBe("1250.99");
    expect(sanitizeMoneyInput(".5")).toBe("0.5");
  });

  it("supports manager-authorized fractional quantities", () => {
    expect(quantityToThousandths("1.250")).toBe(1_250);
    expect(isDecimalQuantity("1.250")).toBe(true);
    expect(isDecimalQuantity("2")).toBe(false);
    expect(lineTotalCents("10.00", "1.250")).toBe(1_250);
  });
});
