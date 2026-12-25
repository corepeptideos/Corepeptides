import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildVizzoTransactionBody,
  normalizeVizzoPhone,
  parseVizzoSignatureHeader,
  toCents,
  verifyVizzoSignature,
  whatsappSuffix,
} from "./vizzo";

const SECRET = "whsec_0123456789abcdef0123456789abcdef0123456789abcdef";

function sign(t: number, rawBody: string, secret: string): string {
  const v1 = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

describe("vizzo", () => {
  it("converte reais para centavos sem erro de ponto flutuante", () => {
    expect(toCents(199.9)).toBe(19990);
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(50)).toBe(5000);
  });

  it("normaliza o WhatsApp para +55 + DDD + número", () => {
    expect(normalizeVizzoPhone("(37) 99999-0000")).toBe("+5537999990000");
    expect(normalizeVizzoPhone("37999990000")).toBe("+5537999990000");
    expect(normalizeVizzoPhone("5537999990000")).toBe("+5537999990000");
  });

  it("tira os últimos 4 dígitos do WhatsApp", () => {
    expect(whatsappSuffix("(37) 99999-0000")).toBe("0000");
    expect(whatsappSuffix("37999990001")).toBe("0001");
  });

  it("monta o corpo Pix sem paymentMethod e com o pagador completo", () => {
    const body = buildVizzoTransactionBody({
      amountCents: 19990,
      customer: { name: "Maria Silva", cpf: "123.456.789-09", email: "maria@email.com", whatsapp: "(37) 99999-0000" },
      items: [{ title: "Tirzepatida 30mg", quantity: 2, unitPrice: 7495 }],
      method: "pix",
      postbackUrl: "https://corepeptides.netlify.app/api/vizzo/postback",
      returnUrl: null,
    });
    expect(body["amount"]).toBe(19990);
    expect(body["paymentMethod"]).toBeUndefined();
    expect(body["returnUrl"]).toBeUndefined();
    expect(body["customer"]).toEqual({
      name: "Maria Silva",
      document: { number: "12345678909" },
      email: "maria@email.com",
      phone: "+5537999990000",
    });
    expect(body["postbackUrl"]).toBe("https://corepeptides.netlify.app/api/vizzo/postback");
  });

  it("monta o corpo do cartão com paymentMethod e returnUrl", () => {
    const body = buildVizzoTransactionBody({
      amountCents: 19990,
      customer: { name: "Maria Silva", cpf: "12345678909", email: "maria@email.com", whatsapp: "37999990000" },
      items: [{ title: "Tirzepatida 30mg", quantity: 1, unitPrice: 19990 }],
      method: "card",
      postbackUrl: "https://corepeptides.netlify.app/api/vizzo/postback",
      returnUrl: "https://corepeptides.netlify.app/pedido?codigo=PED-0001",
    });
    expect(body["paymentMethod"]).toBe("card");
    expect(body["returnUrl"]).toBe("https://corepeptides.netlify.app/pedido?codigo=PED-0001");
  });

  it("lê o header de assinatura e recusa formato inválido", () => {
    const parsed = parseVizzoSignatureHeader("t=1791824530,v1=" + "a".repeat(64));
    expect(parsed).toEqual({ t: 1791824530, v1: "a".repeat(64) });
    expect(parseVizzoSignatureHeader(null)).toBeNull();
    expect(parseVizzoSignatureHeader("t=abc,v1=xyz")).toBeNull();
    expect(parseVizzoSignatureHeader("v1=" + "a".repeat(64))).toBeNull();
  });

  it("aceita a assinatura válida (HMAC-SHA256 de <t>.<corpo cru>)", async () => {
    const rawBody = '{"id":1234,"event":"venda.paga","status":"paid","reference":"PED-0001"}';
    const now = 1791824530;
    const header = sign(now, rawBody, SECRET);
    await expect(
      verifyVizzoSignature({ rawBody, signatureHeader: header, secret: SECRET, nowSeconds: now }),
    ).resolves.toBe(true);
  });

  it("recusa segredo errado, corpo alterado e assinatura sem t", async () => {
    const rawBody = '{"id":1234,"event":"venda.paga","status":"paid"}';
    const now = 1791824530;
    const header = sign(now, rawBody, SECRET);
    await expect(
      verifyVizzoSignature({ rawBody, signatureHeader: header, secret: "whsec_errado", nowSeconds: now }),
    ).resolves.toBe(false);
    await expect(
      verifyVizzoSignature({ rawBody: rawBody + " ", signatureHeader: header, secret: SECRET, nowSeconds: now }),
    ).resolves.toBe(false);
    await expect(
      verifyVizzoSignature({ rawBody, signatureHeader: null, secret: SECRET, nowSeconds: now }),
    ).resolves.toBe(false);
  });

  it("recusa assinatura com mais de 5 minutos de distância do relógio", async () => {
    const rawBody = '{"id":1234,"event":"venda.paga","status":"paid"}';
    const now = 1791824530;
    const oldHeader = sign(now - 301, rawBody, SECRET);
    await expect(
      verifyVizzoSignature({ rawBody, signatureHeader: oldHeader, secret: SECRET, nowSeconds: now }),
    ).resolves.toBe(false);
    const freshHeader = sign(now - 299, rawBody, SECRET);
    await expect(
      verifyVizzoSignature({ rawBody, signatureHeader: freshHeader, secret: SECRET, nowSeconds: now }),
    ).resolves.toBe(true);
  });
});
