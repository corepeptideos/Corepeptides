// Todas as 23 imagens de feedback enviadas pela própria Gabriela
// (feedbacks-90a9c0ee.zip, extraído em
// ~/workspace/site-reorg/feedbacks-ela/), usadas exatamente como ela
// enviou — sem corte, tarja ou edição. Não há texto transcrito:
// a página exibe só o print, sem espaço vazio.
//
// "source" é só a referência interna do print (F01, F02, ...),
// para rastrear a origem; não é exibido como identificação.
// "image" é o print real da conversa. Os arquivos estão em
// src/assets/feedbacks/.
//
// 23 imagens: F01–F17, F20, F21, F23, F25–F27. F18, F19, F22 e F24
// não estavam no zip enviado por ela, por isso não estão aqui.

import img_f01 from "@/assets/feedbacks/feedback-f01.jpg";
import img_f02 from "@/assets/feedbacks/feedback-f02.jpg";
import img_f03 from "@/assets/feedbacks/feedback-f03.jpg";
import img_f04 from "@/assets/feedbacks/feedback-f04.jpg";
import img_f05 from "@/assets/feedbacks/feedback-f05.jpg";
import img_f06 from "@/assets/feedbacks/feedback-f06.jpg";
import img_f07 from "@/assets/feedbacks/feedback-f07.jpg";
import img_f08 from "@/assets/feedbacks/feedback-f08.jpg";
import img_f09 from "@/assets/feedbacks/feedback-f09.jpg";
import img_f10 from "@/assets/feedbacks/feedback-f10.jpg";
import img_f11 from "@/assets/feedbacks/feedback-f11.jpg";
import img_f12 from "@/assets/feedbacks/feedback-f12.jpg";
import img_f13 from "@/assets/feedbacks/feedback-f13.jpg";
import img_f14 from "@/assets/feedbacks/feedback-f14.jpg";
import img_f15 from "@/assets/feedbacks/feedback-f15.jpg";
import img_f16 from "@/assets/feedbacks/feedback-f16.jpg";
import img_f17 from "@/assets/feedbacks/feedback-f17.jpg";
import img_f20 from "@/assets/feedbacks/feedback-f20.jpg";
import img_f21 from "@/assets/feedbacks/feedback-f21.jpg";
import img_f23 from "@/assets/feedbacks/feedback-f23.jpg";
import img_f25 from "@/assets/feedbacks/feedback-f25.jpg";
import img_f26 from "@/assets/feedbacks/feedback-f26.jpg";
import img_f27 from "@/assets/feedbacks/feedback-f27.jpg";

export type FeedbackGroup = "qualidade" | "atendimento" | "entrega";

export type Feedback = {
  id: string;
  group: FeedbackGroup;
  source: string;
  image: string;
};

export const feedbackGroups: { id: FeedbackGroup; title: string; description: string }[] = [
  {
    id: "qualidade",
    title: "Qualidade do produto",
    description: "Relatos de uso e de resultados alcançados conferidos pelos clientes.",
  },
  {
    id: "atendimento",
    title: "Atendimento",
    description: "Relatos de quem foi atendido com atenção do início ao fim.",
  },
  {
    id: "entrega",
    title: "Entrega e confiança",
    description: "Relatos de pedidos recebidos e de clientes que voltaram a comprar.",
  },
];

export const feedbacks: Feedback[] = [
  { id: "f01", group: "qualidade", source: "F01", image: img_f01 },
  { id: "f02", group: "qualidade", source: "F02", image: img_f02 },
  { id: "f03", group: "qualidade", source: "F03", image: img_f03 },
  { id: "f04", group: "qualidade", source: "F04", image: img_f04 },
  { id: "f26", group: "qualidade", source: "F26", image: img_f26 },
  { id: "f07", group: "atendimento", source: "F07", image: img_f07 },
  { id: "f15", group: "atendimento", source: "F15", image: img_f15 },
  { id: "f20", group: "atendimento", source: "F20", image: img_f20 },
  { id: "f21", group: "atendimento", source: "F21", image: img_f21 },
  { id: "f05", group: "entrega", source: "F05", image: img_f05 },
  { id: "f06", group: "entrega", source: "F06", image: img_f06 },
  { id: "f08", group: "entrega", source: "F08", image: img_f08 },
  { id: "f09", group: "entrega", source: "F09", image: img_f09 },
  { id: "f10", group: "entrega", source: "F10", image: img_f10 },
  { id: "f11", group: "entrega", source: "F11", image: img_f11 },
  { id: "f12", group: "entrega", source: "F12", image: img_f12 },
  { id: "f13", group: "entrega", source: "F13", image: img_f13 },
  { id: "f14", group: "entrega", source: "F14", image: img_f14 },
  { id: "f16", group: "entrega", source: "F16", image: img_f16 },
  { id: "f17", group: "entrega", source: "F17", image: img_f17 },
  { id: "f23", group: "entrega", source: "F23", image: img_f23 },
  { id: "f25", group: "entrega", source: "F25", image: img_f25 },
  { id: "f27", group: "entrega", source: "F27", image: img_f27 },
];
