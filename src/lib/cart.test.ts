import { describe, expect, it } from "vitest";
import {
  addToCart,
  buildWhatsAppMessage,
  cartTotals,
  removeFromCart,
  setQuantity,
  type PricedItem,
} from "./cart";

const items: Record<string, PricedItem> = {
  a: { id: "a", name: "BPC-157", amount: "5 mg", price: 249, wholesalePrice: 199 },
  b: { id: "b", name: "Semaglutida", amount: "5 mg", price: 389, wholesalePrice: 299 },
};
const lookup = (id: string) => items[id];

describe("cart", () => {
  it("calculates the total automatically from price × quantity", () => {
    const lines = addToCart(addToCart([], "a", 2), "b", 1);
    expect(cartTotals(lines, lookup)).toEqual({ itemCount: 3, subtotal: 887 });
  });

  it("updates the total when the quantity changes", () => {
    const lines = setQuantity(addToCart([], "a", 1), "a", 4);
    expect(cartTotals(lines, lookup).subtotal).toBe(996);
  });

  it("adding the same product again increases its quantity", () => {
    const lines = addToCart(addToCart([], "a"), "a");
    expect(lines).toEqual([{ productId: "a", quantity: 2 }]);
  });

  it("removes the item when quantity goes to zero or it is removed", () => {
    expect(setQuantity(addToCart([], "a", 2), "a", 0)).toEqual([]);
    expect(removeFromCart(addToCart([], "b"), "b")).toEqual([]);
  });

  it("WhatsApp order message lists items and the total", () => {
    const msg = buildWhatsAppMessage(addToCart([], "a", 2), lookup, "Core Peptides");
    expect(msg).toContain("2x BPC-157 5 mg");
    expect(msg).toContain("Total: R$ 498,00");
  });

  it("applies the wholesale price automatically at 10 units in the cart", () => {
    expect(cartTotals(addToCart([], "a", 9), lookup).subtotal).toBe(9 * 249);
    expect(cartTotals(addToCart([], "a", 10), lookup).subtotal).toBe(10 * 199);
    expect(cartTotals(addToCart([], "a", 12), lookup).subtotal).toBe(12 * 199);
  });

  it("applies wholesale on the cart total, not per product", () => {
    // 6 + 6 = 12 items in the cart, so both products get the wholesale price.
    const lines = addToCart(addToCart([], "a", 6), "b", 6);
    expect(cartTotals(lines, lookup).subtotal).toBe(6 * 199 + 6 * 299);
  });

  it("marks the wholesale line in the WhatsApp order message", () => {
    const msg = buildWhatsAppMessage(addToCart([], "a", 10), lookup, "Core Peptides");
    expect(msg).toContain("(atacado)");
    expect(msg).toContain("Total: R$ 1.990,00");
  });
});
