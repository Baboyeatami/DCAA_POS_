import { AppError } from "./errors.js";

const MONEY_PATTERN = /^\d{1,10}(?:\.\d{1,6})?$/;
const QUANTITY_PATTERN = /^\d{1,7}(?:\.\d{1,3})?$/;

export function parseMoneyToCents(value: string): number {
  if (!MONEY_PATTERN.test(value)) {
    throw new AppError(400, "INVALID_MONEY", "Money has an invalid format.");
  }

  const [whole = "0", fraction = ""] = value.split(".");
  const fractionalCents = Math.round(
    (Number(fraction.padEnd(6, "0")) * 100) / 1_000_000,
  );
  return Number(whole) * 100 + fractionalCents;
}

export function formatCents(cents: number): string {
  const absolute = Math.abs(cents);
  const prefix = cents < 0 ? "-" : "";
  return `${prefix}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, "0")}`;
}

export function parseQuantityToThousandths(value: string): number {
  if (!QUANTITY_PATTERN.test(value)) {
    throw new AppError(
      400,
      "INVALID_QUANTITY",
      "Quantity must be positive with at most three decimals.",
    );
  }

  const [whole = "0", fraction = ""] = value.split(".");
  const result = Number(whole) * 1_000 + Number(fraction.padEnd(3, "0"));
  if (result <= 0) {
    throw new AppError(400, "INVALID_QUANTITY", "Quantity must be greater than zero.");
  }
  return result;
}

export function calculateLineTotalCents(
  unitPriceCents: number,
  quantityThousandths: number,
): number {
  return Math.round((unitPriceCents * quantityThousandths) / 1_000);
}
