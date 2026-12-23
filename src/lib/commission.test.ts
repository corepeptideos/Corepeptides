import { describe, expect, it } from "vitest";
import { DEFAULT_SELLER_RATE, commissionForReceipt, paymentStatusFor, pendingCommission, saleTotal } from "./commission";

describe("regras de comissão", () => {
  it("novos vendedores começam com 5%", () => {
    expect(DEFAULT_SELLER_RATE).toBe(5);
  });

  it("comissão é calculada sobre o valor recebido, não sobre o total", () => {
    // venda de R$ 400 com R$ 100 recebidos a 5% → R$ 5,00
    expect(commissionForReceipt(0, 100, 5)).toBe(5);
  });

  it("valor pendente não libera comissão: fica como pendente", () => {
    expect(pendingCommission(400, 100, 5, "partial")).toBe(15);
  });

  it("pagamentos parciais somam exatamente o percentual do total recebido", () => {
    const a = commissionForReceipt(0, 33.33, 5);
    const b = commissionForReceipt(33.33, 33.33, 5);
    const c = commissionForReceipt(66.66, 33.34, 5);
    expect(Math.round((a + b + c) * 100) / 100).toBe(5);
  });

  it("estorno gera ajuste negativo de comissão", () => {
    expect(commissionForReceipt(400, -400, 8)).toBe(-32);
  });

  it("venda cancelada não tem comissão pendente", () => {
    expect(pendingCommission(400, 0, 5, "cancelled")).toBe(0);
  });

  it("situação do pagamento segue o valor recebido", () => {
    expect(paymentStatusFor(400, 0)).toBe("pending");
    expect(paymentStatusFor(400, 100)).toBe("partial");
    expect(paymentStatusFor(400, 400)).toBe("paid");
    expect(paymentStatusFor(400, 400, true)).toBe("cancelled");
  });

  it("total da venda soma quantidade × preço", () => {
    expect(saleTotal([{ quantity: 2, unitPrice: 150 }, { quantity: 1, unitPrice: 100 }])).toBe(400);
  });
});
