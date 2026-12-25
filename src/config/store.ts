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
  pixKey: "37984100596",
  pixKeyDisplay: "(37) 98410-0596",
  /**
   * Frete fixo por pedido (R$ 50,00). Somado ao total no checkout e
   * no servidor (função create_order, que soma o mesmo valor).
   * Manter igual ao valor em
   * supabase/migrations/20261225_pedidos_frete_rastreio_historico.sql.
   * Confirmar com o chefe se vale para todos os pedidos, sem exceções.
   */
  freightFixed: 50,
  /**
   * Link de rastreio da entrega: {codigo} vira o código de rastreio
   * digitado pela equipe. Se a transportadora mudar, trocar só aqui.
   */
  trackingUrlTemplate:
    "https://rastreamento.correios.com.br/app/index.php?objeto={codigo}",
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

/** Link para o cliente acompanhar a entrega com o código de rastreio. */
export function trackingUrl(code: string): string {
  return STORE.trackingUrlTemplate.replace("{codigo}", encodeURIComponent(code.trim()));
}
