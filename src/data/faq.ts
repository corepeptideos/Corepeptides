export type FaqItem = { question: string; answer: string };

export const faq: FaqItem[] = [

  {
    question: "Como faço um pedido?",
    answer:
      "Adicione os produtos ao carrinho, confira as quantidades e clique em “Finalizar compra”. Preencha seus dados e o endereço de entrega, faça o Pix para a chave mostrada na tela e confirme o pedido. Nossa equipe confirma o pagamento e separa seu pedido para envio.",
  },
 
  {
    question: "Como os peptídeos liofilizados devem ser armazenados?",
    answer:
      "Orientação geral para peptídeos liofilizados: manter entre −20 °C e 2–8 °C, protegido da luz e da umidade.",
  },
  {
    question: "Vocês enviam para todo o Brasil?",
    answer:
      "Sim. O frete é fixo de R$ 50,00 por pedido. O prazo de entrega é informado pelo atendimento no WhatsApp, de acordo com o CEP de destino.",
  },
  {
    question: "Quais formas de pagamento são aceitas?",
    answer: "Atualmente o pagamento é por Pix, direto no checkout do site.",
  },
];
