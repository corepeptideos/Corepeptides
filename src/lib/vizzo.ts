/**
 * Vizzo Payments — helpers puros (sem segredo, sem acesso a rede).
 *
 * O token da Vizzo e o segredo do postback vivem só no servidor
 * (variáveis de ambiente) e nunca passam por este arquivo no navegador.
 * Detalhes da API conferidos na documentação oficial em 2026-12-25:
 * docs.vizzopayments.com (cobranças-pix, cartao, avisos, sandbox).
 */

export const VIZZO_SITE_ORIGIN = "https://corepeptides.netlify.app";
export const VIZZO_POSTBACK_PATH = "/api/vizzo/postback";
export const VIZZO_POSTBACK_URL = `${VIZZO_SITE_ORIGIN}${VIZZO_POSTBACK_PATH}`;

/** Tolerância do `t` da assinatura do postback: 5 minutos (300 s). */
export const VIZZO_SIGNATURE_TOLERANCE_SECONDS = 300;

export type VizzoPaymentMethod = "pix" | "card";

export type VizzoPixCharge = {
  method: "pix";
  orderCode: string;
  insertId: number | null;
  /** Pix copia e cola (texto). */
  copyPaste: string;
  /** URL da imagem do QR quando o provedor informa; em geral é null. */
  qrCodeUrl: string | null;
  /** ISO 8601 ou null quando o provedor não informa (vale 24 h). */
  expiresAt: string | null;
};

export type VizzoCardCharge = {
  method: "card";
  orderCode: string;
  /** URL da página de pagamento (checkout hospedado). Uso único. */
  checkoutUrl: string;
  /** Sempre 1 h depois da criação. */
  expiresAt: string | null;
};

export type VizzoCharge = VizzoPixCharge | VizzoCardCharge;

/** R$ 199,90 -> 19990 (centavos, inteiro, como a Vizzo exige). */
export function toCents(totalBRL: number): number {
  return Math.round(totalBRL * 100);
}

/**
 * WhatsApp do cliente no formato que a Vizzo espera: `+55` + DDD + número.
 * Aceita "(37) 99999-0000", "37999990000" ou já com 55 na frente.
 */
export function normalizeVizzoPhone(whatsapp: string): string {
  const digits = whatsapp.replace(/\D/g, "");
  if (digits.length === 0) return "";
  if (digits.startsWith("55") && digits.length >= 12) return `+${digits}`;
  return `+55${digits}`;
}

/** Últimos 4 dígitos do WhatsApp, para conferir o dono do pedido. */
export function whatsappSuffix(whatsapp: string): string {
  return whatsapp.replace(/\D/g, "").slice(-4);
}

export type VizzoCustomer = {
  name: string;
  cpf: string;
  email: string;
  whatsapp: string;
};

export type VizzoTransactionItem = {
  title: string;
  quantity: number;
  unitPrice: number;
};

/**
 * Monta o corpo do POST /transactions. É determinístico a partir dos
 * dados do pedido guardados no banco — por isso o reenvio com a mesma
 * Idempotency-Key devolve a mesma cobrança em vez de criar outra.
 */
export function buildVizzoTransactionBody(args: {
  amountCents: number;
  customer: VizzoCustomer;
  items: VizzoTransactionItem[];
  method: VizzoPaymentMethod;
  postbackUrl: string;
  returnUrl: string | null;
}): Record<string, unknown> {
  const body: Record<string, unknown> = {
    amount: args.amountCents,
    customer: {
      name: args.customer.name,
      document: { number: args.customer.cpf.replace(/\D/g, "") },
      email: args.customer.email,
      phone: normalizeVizzoPhone(args.customer.whatsapp),
    },
    items: args.items.map((item) => ({
      title: item.title,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
    postbackUrl: args.postbackUrl,
  };
  // Sem o campo (ou outro valor) a cobrança é Pix; "card" = cartão.
  if (args.method === "card") {
    body["paymentMethod"] = "card";
    // Só no checkout hospedado: botão "Voltar à loja" na página de
    // pagamento confirmado. No Pix é ignorado.
    if (args.returnUrl) body["returnUrl"] = args.returnUrl;
  }
  return body;
}

/** Erros da Vizzo: decidir pelo `code`, nunca pelo texto. */
export function vizzoErrorMessage(code: string | null, httpStatus: number): string {
  switch (code) {
    case "cartao_desligado":
    case "cartao_sem_rota":
    case "cartao_config_invalida":
      return "O pagamento com cartão está indisponível no momento. Pague com Pix.";
    case "cartao_valor_fora_da_faixa":
      return "Este valor não pode ser pago com cartão. Pague com Pix.";
    case "provedor_indisponivel":
    case "checkout_indisponivel":
    case "fora_do_horario":
      return "O pagamento online está indisponível no momento. Tente novamente em alguns minutos.";
    case "conta_inativa":
    case "token_sem_permissao":
      return "O pagamento online está indisponível no momento. Avise a equipe.";
    case "valor_abaixo_do_minimo":
    case "valor_acima_do_maximo":
    case "valor_abaixo_das_taxas":
      return "Este valor não pode ser cobrado online. Avise a equipe.";
    case "idempotency_key_em_conflito":
      return "Este pedido já tem uma cobrança em andamento. Acompanhe o pedido para ver o QR Code.";
    default:
      if (httpStatus === 429) return "Muitas tentativas. Aguarde um pouco e tente novamente.";
      return "Não foi possível criar a cobrança online. Tente novamente.";
  }
}

type ParsedSignature = { t: number; v1: string };

/** `t=<unix>,v1=<hex>` -> { t, v1 }. Qualquer outro formato é null. */
export function parseVizzoSignatureHeader(header: string | null): ParsedSignature | null {
  if (!header) return null;
  const parts = header.split(",").map((p) => p.trim());
  let t: number | null = null;
  let v1: string | null = null;
  for (const part of parts) {
    if (part.startsWith("t=")) {
      const n = Number(part.slice(2));
      if (Number.isFinite(n)) t = n;
    } else if (part.startsWith("v1=")) {
      v1 = part.slice(3);
    }
  }
  if (t === null || !v1 || !/^[0-9a-f]{64}$/.test(v1)) return null;
  return { t, v1 };
}

function toHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Comparação em tempo constante (mesmo tamanho; hex minúsculo). */
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Confere a assinatura do postback (header `X-Vizzo-Signature`).
 *
 * Algoritmo exato da documentação: mensagem = `<t>.<corpo cru>`;
 * HMAC-SHA256 com o segredo inteiro como texto UTF-8 (com o prefixo
 * `whsec_`); `v1` = resultado em hexadecimal minúsculo. Recusa `t`
 * com mais de 5 minutos de distância do relógio.
 *
 * O corpo tem de ser o texto cru, exatamente como chegou — nunca
 * converter para objeto e voltar para texto (muda espaços e ordem).
 */
export async function verifyVizzoSignature(args: {
  rawBody: string;
  signatureHeader: string | null;
  secret: string;
  nowSeconds?: number;
}): Promise<boolean> {
  const parsed = parseVizzoSignatureHeader(args.signatureHeader);
  if (!parsed) return false;
  if (!args.secret) return false;
  const now = args.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - parsed.t) > VIZZO_SIGNATURE_TOLERANCE_SECONDS) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(args.secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${parsed.t}.${args.rawBody}`),
  );
  return timingSafeEqualHex(toHex(signed), parsed.v1);
}
