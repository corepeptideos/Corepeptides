// Pure cart math, kept free of React so it can be tested and reused on a server later.
export type CartLine = { productId: string; quantity: number };
export type PricedItem = {
  id: string;
  name: string;
  amount: string;
  price: number;
  wholesalePrice?: number;
};

// A partir desta quantidade TOTAL de unidades no carrinho (somando
// produtos diferentes), o preço unitário de TODOS os itens passa
// automaticamente a ser o de atacado (regra da loja: min 10 un. no
// carrinho). Ex.: 6 un. de um produto + 6 un. de outro = 12 un. no
// carrinho, então os dois já entram no atacado.
export const WHOLESALE_MIN_QUANTITY = 10;

export function isWholesaleQuantity(quantity: number): boolean {
  return quantity >= WHOLESALE_MIN_QUANTITY;
}

/** Quantidade que ainda falta para o atacado (0 quando já atingiu). */
export function unitsToWholesale(quantity: number): number {
  return Math.max(0, WHOLESALE_MIN_QUANTITY - quantity);
}

/**
 * Preço unitário efetivo de um item: atacado quando a quantidade TOTAL
 * do carrinho é >= 10, varejo abaixo disso. O segundo parâmetro é o
 * total de unidades do carrinho, não a quantidade deste produto.
 * Sem atacado cadastrado, vale o varejo.
 */
export function unitPrice(item: PricedItem, totalQuantity: number): number {
  if (
    isWholesaleQuantity(totalQuantity) &&
    item.wholesalePrice !== undefined &&
    item.wholesalePrice < item.price
  ) {
    return item.wholesalePrice;
  }
  return item.price;
}

export const MAX_QUANTITY = 99;

export function addToCart(lines: CartLine[], productId: string, quantity = 1): CartLine[] {
  const existing = lines.find((l) => l.productId === productId);
  if (existing) {
    return setQuantity(lines, productId, existing.quantity + quantity);
  }
  if (quantity <= 0) return lines;
  return [...lines, { productId, quantity: Math.min(quantity, MAX_QUANTITY) }];
}

export function setQuantity(lines: CartLine[], productId: string, quantity: number): CartLine[] {
  if (quantity <= 0) return lines.filter((l) => l.productId !== productId);
  const q = Math.min(Math.floor(quantity), MAX_QUANTITY);
  return lines.map((l) => (l.productId === productId ? { ...l, quantity: q } : l));
}

export function removeFromCart(lines: CartLine[], productId: string): CartLine[] {
  return lines.filter((l) => l.productId !== productId);
}

export type CartTotals = { itemCount: number; subtotal: number };

export function cartTotals(
  lines: CartLine[],
  lookup: (id: string) => PricedItem | undefined,
): CartTotals {
  let itemCount = 0;
  let subtotal = 0;
  const totalQuantity = lines.reduce((sum, l) => sum + l.quantity, 0);
  for (const line of lines) {
    const item = lookup(line.productId);
    if (!item) continue;
    itemCount += line.quantity;
    subtotal += unitPrice(item, totalQuantity) * line.quantity;
  }
  return { itemCount, subtotal: Math.round(subtotal * 100) / 100 };
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
    .format(value)
    .replace(/\u00a0/g, " ");
}

export function buildWhatsAppMessage(
  lines: CartLine[],
  lookup: (id: string) => PricedItem | undefined,
  storeName: string,
): string {
  const rows: string[] = [];
  const totalQuantity = lines.reduce((sum, l) => sum + l.quantity, 0);
  for (const line of lines) {
    const item = lookup(line.productId);
    if (!item) continue;
    const price = unitPrice(item, totalQuantity);
    const wholesale = isWholesaleQuantity(totalQuantity) && price !== item.price;
    rows.push(
      `• ${line.quantity}x ${item.name} ${item.amount} — ${formatBRL(price * line.quantity)}${wholesale ? " (atacado)" : ""}`,
    );
  }
  const { subtotal } = cartTotals(lines, lookup);
  return [
    `Olá, ${storeName}! Gostaria de fazer o seguinte pedido:`,
    "",
    ...rows,
    "",
    `Total: ${formatBRL(subtotal)}`,
    "",
    "Aguardo confirmação de disponibilidade, frete e pagamento.",
  ].join("\n");
}
