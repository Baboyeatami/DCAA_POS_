const MONEY_PATTERN = /^\d{1,10}(?:\.\d{1,2})?$/;
const QUANTITY_PATTERN = /^\d{1,7}(?:\.\d{1,3})?$/;

export function moneyToCents(value: string): number | null {
  if (!MONEY_PATTERN.test(value)) {
    return null;
  }
  const [whole = "0", fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function formatCents(cents: number): string {
  const absolute = Math.abs(cents);
  const prefix = cents < 0 ? "-" : "";
  return `${prefix}${Math.floor(absolute / 100).toLocaleString("en-PH")}.${String(
    absolute % 100,
  ).padStart(2, "0")}`;
}

export function centsToMoneyInput(cents: number): string {
  const safeCents = Math.max(0, Math.trunc(cents));
  return `${Math.floor(safeCents / 100)}.${String(safeCents % 100).padStart(
    2,
    "0",
  )}`;
}

export function sanitizeMoneyInput(value: string): string {
  const sanitized = value.replace(/[^\d.]/g, "");
  const hasDecimalPoint = sanitized.includes(".");
  const [whole = "", ...fractionParts] = sanitized.split(".");
  const normalizedWhole = whole.slice(0, 10) || (hasDecimalPoint ? "0" : "");
  const fraction = fractionParts.join("").slice(0, 2);
  return hasDecimalPoint
    ? `${normalizedWhole}.${fraction}`
    : normalizedWhole;
}

export function quantityToThousandths(value: string): number | null {
  if (!QUANTITY_PATTERN.test(value)) {
    return null;
  }
  const [whole = "0", fraction = ""] = value.split(".");
  const quantity = Number(whole) * 1_000 + Number(fraction.padEnd(3, "0"));
  return quantity > 0 ? quantity : null;
}

export function lineTotalCents(price: string, quantity: string): number {
  const priceCents = moneyToCents(price) ?? 0;
  const quantityThousandths = quantityToThousandths(quantity) ?? 0;
  return Math.round((priceCents * quantityThousandths) / 1_000);
}

export function isDecimalQuantity(quantity: string): boolean {
  const thousandths = quantityToThousandths(quantity);
  return thousandths !== null && thousandths % 1_000 !== 0;
}
