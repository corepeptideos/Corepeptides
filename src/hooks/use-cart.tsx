import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type React from "react";
import {
  addToCart,
  buildWhatsAppMessage,
  cartTotals,
  removeFromCart,
  setQuantity,
  type CartLine,
} from "@/lib/cart";
import { getProductById } from "@/lib/catalog";
import { PRIMARY_SELLER, SELLERS, STORE, sellerWhatsappUrl, type Seller } from "@/config/store";
import type { Product } from "@/data/products";

const STORAGE_KEY = "core-peptides-cart";

type CartContextValue = {
  lines: CartLine[];
  items: { product: Product; quantity: number }[];
  itemCount: number;
  subtotal: number;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  add: (productId: string, quantity?: number) => void;
  update: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  seller: Seller;
  setSellerId: (id: string) => void;
  checkoutUrl: string;
};

// Kept on globalThis so a hot reload of this file reuses the same context instead of
// creating a new one that the already-mounted provider does not supply.
const globalCart = globalThis as { __coreCartContext?: React.Context<CartContextValue | null> };
const CartContext = (globalCart.__coreCartContext ??= createContext<CartContextValue | null>(null));

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const [sellerId, setSellerId] = useState(PRIMARY_SELLER.id);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setLines(
            parsed.filter(
              (l): l is CartLine =>
                typeof l?.productId === "string" &&
                typeof l?.quantity === "number" &&
                !!getProductById(l.productId),
            ),
          );
        }
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  const add = useCallback((productId: string, quantity = 1) => {
    setLines((prev) => addToCart(prev, productId, quantity));
  }, []);
  const update = useCallback((productId: string, quantity: number) => {
    setLines((prev) => setQuantity(prev, productId, quantity));
  }, []);
  const remove = useCallback((productId: string) => {
    setLines((prev) => removeFromCart(prev, productId));
  }, []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartContextValue>(() => {
    const items = lines.flatMap((l) => {
      const product = getProductById(l.productId);
      return product ? [{ product, quantity: l.quantity }] : [];
    });
    const { itemCount, subtotal } = cartTotals(lines, getProductById);
    const message = buildWhatsAppMessage(lines, getProductById, STORE.name);
    const seller = SELLERS.find((x) => x.id === sellerId) ?? PRIMARY_SELLER;
    return {
      lines,
      items,
      itemCount,
      subtotal,
      isOpen,
      setOpen,
      add,
      update,
      remove,
      clear,
      seller,
      setSellerId,
      checkoutUrl: sellerWhatsappUrl(seller, message),
    };
  }, [lines, isOpen, sellerId, add, update, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
