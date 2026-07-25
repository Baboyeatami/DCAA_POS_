import { describe, expect, it } from "vitest";

import {
  addCartLine,
  cartItemCount,
  cartTotalCents,
  removeCartLine,
} from "./cart";
import type { CatalogItem } from "@/types/api";

const item: CatalogItem = {
  id: "42",
  name: "Lunch",
  description: "",
  price: "25.50",
  barcode: "123",
  categoryId: "1",
};

describe("cart helpers", () => {
  it("adds, totals, and removes stable cart lines", () => {
    const first = addCartLine([], item, "2", "line-1");
    const second = addCartLine(first, item, "1", "line-2");

    expect(cartItemCount(second)).toBe(3);
    expect(cartTotalCents(second)).toBe(7_650);
    expect(removeCartLine(second, "line-1")).toEqual([second[1]]);
  });
});
