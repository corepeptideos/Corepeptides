// Store-wide settings. Edit here to change contact details shown across the site.
export const STORE = {
  name: "Core Peptides",
  /** Short sentence shown under the logo in the footer. Leave empty to hide it. */
  tagline: "" as string,
  hours: "Segunda a domingo — aberta 24 horas",
  /**
   * Chave Pix (telefone, só dígitos) do checkout manual. O cliente paga
   * para esta chave e confirma o pedido; a equipe confirma o pagamento
   * na tela de Embalagem. Manter igual à chave em
   * supabase/migrations/20261222_orders.sql (função create_order).
   */
  pixKey: "9999999999",
  pixKeyDisplay: "(99) 99999-9999",
  researchNotice:
    "",
} as const;

export type Seller = {
  id: string;
  name: string;
  role: string;
  /** Country code + area code + number, digits only. */
  whatsappNumber: string;
  whatsappDisplay: string;
};

// Add new sellers to this list. With more than one, the cart lets the customer choose who
// receives the order on WhatsApp.
export const SELLERS: Seller[] = [
  {
    id: "nicolly",
    name: "Nicolly",
    role: "Vendedora",
    whatsappNumber: "5537998040972",
    whatsappDisplay: "(37) 99804-0972",
  },
];

export const PRIMARY_SELLER: Seller = SELLERS[0] ?? {
  id: "loja",
  name: STORE.name,
  role: "Atendimento",
  whatsappNumber: "5537998040972",
  whatsappDisplay: "(37) 99804-0972",
};

export function sellerWhatsappUrl(seller: Seller, message: string): string {
  return `https://wa.me/${seller.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
