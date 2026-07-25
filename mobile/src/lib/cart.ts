import type { CartLine, CatalogItem } from "@/types/api";
import { lineTotalCents } from "./money";

export function addCartLine(
  lines: CartLine[],
  item: CatalogItem,
  quantity: string,
  lineId: string,
): CartLine[] {
  return [...lines, { id: lineId, item, quantity }];
}

export function removeCartLine(lines: CartLine[], lineId: string): CartLine[] {
  return lines.filter((line) => line.id !== lineId);
}

export function cartTotalCents(lines: CartLine[]): number {
  return lines.reduce(
    (total, line) => total + lineTotalCents(line.item.price, line.quantity),
    0,
  );
}

export function cartItemCount(lines: CartLine[]): number {
  return lines.reduce((total, line) => {
    const quantity = Number(line.quantity);
    return total + (Number.isFinite(quantity) ? quantity : 0);
  }, 0);
}
