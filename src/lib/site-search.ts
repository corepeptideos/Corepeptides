/**
 * Busca geral do site (a barra do cabeçalho).
 *
 * A busca do cabeçalho NÃO pesquisa produtos: o catálogo já tem a
 * própria pesquisa dele (CatalogBrowser). Aqui o cliente procura por
 * páginas e seções do site — pedido, frete, Pix, dose, grupo, etc.
 *
 * Cada item tem título, descrição curta, destino (rota e âncora quando
 * for uma seção) e palavras-chave em português. A busca ignora
 * maiúsculas/minúsculas e acentos, e aceita o plural ("pedidos" acha
 * "pedido").
 */

export type SiteSearchResult = {
  title: string;
  description: string;
  to: "/" | "/sobre" | "/feedback" | "/suporte" | "/pedido" | "/carrinho" | "/checkout" | "/contato" | "/termos" | "/privacidade" | "/troca";
  hash?: string;
  keywords: string;
};

export const SITE_SEARCH_INDEX: SiteSearchResult[] = [
  {
    title: "Catálogo",
    description: "Todos os produtos da loja, com preços e categorias.",
    to: "/",
    keywords: "catalogo produtos comprar loja peptideos hormonios",
  },
  {
    title: "Acompanhar pedido",
    description: "Veja se o pagamento foi confirmado, se já foi embalado e o código de rastreio.",
    to: "/pedido",
    keywords:
      "acompanhar pedido rastrear rastreio rastreamento codigo entrega status enviado embalado correios",
  },
  {
    title: "Consultar pedido",
    description: "Digite o número do pedido e veja onde ele está.",
    to: "/suporte",
    hash: "consultar-pedido",
    keywords: "consultar pedido numero pedido acompanhar status",
  },
  {
    title: "Cálculo de dose",
    description: "Calcule a dose em UI, o volume por aplicação e quantas doses rende o frasco.",
    to: "/suporte",
    hash: "calculo-dose",
    keywords: "calculo dose ui seringa dosagem diluicao frasco aplicar ml",
  },
  {
    title: "Grupo VIP",
    description: "Entre no grupo do WhatsApp para novidades e ofertas.",
    to: "/suporte",
    hash: "grupo",
    keywords: "grupo vip whatsapp novidades ofertas entrar grupo",
  },
  {
    title: "Frete",
    description: "Frete fixo de R$ 50,00 por pedido, somado no total do checkout.",
    to: "/checkout",
    keywords: "frete valor frete entrega envio prazo transportadora",
  },
  {
    title: "Pagamento com Pix",
    description: "O pagamento é por Pix, direto no checkout do site.",
    to: "/checkout",
    keywords: "pix pagamento pagar boleto cartao forma pagamento",
  },
  {
    title: "Perguntas frequentes",
    description: "Como fazer um pedido, pagamento, envio e armazenamento dos produtos.",
    to: "/suporte",
    hash: "duvidas",
    keywords:
      "perguntas frequentes duvidas faq como pedir pedido pagamento envio armazenamento guardar liofilizado geladeira",
  },
  {
    title: "Carrinho",
    description: "Revise os produtos e as quantidades antes de finalizar a compra.",
    to: "/carrinho",
    keywords: "carrinho sacola revisar produtos quantidades",
  },
  {
    title: "Finalizar compra",
    description: "Preencha seus dados e o endereço de entrega e pague com Pix.",
    to: "/checkout",
    keywords: "finalizar compra checkout pagar pedido dados endereco entrega",
  },
  {
    title: "Sobre nós",
    description: "Conheça a Core Peptides e como trabalhamos.",
    to: "/sobre",
    keywords: "sobre nos quem somos loja empresa",
  },
  {
    title: "Feedback dos clientes",
    description: "O que os clientes dizem sobre os produtos e o atendimento.",
    to: "/feedback",
    keywords: "feedback avaliacao depoimentos clientes opiniao comentarios",
  },
  {
    title: "Suporte",
    description: "Ajuda, Grupo VIP, cálculo de dose e consulta de pedidos.",
    to: "/suporte",
    keywords: "suporte ajuda atendimento duvidas",
  },
  {
    title: "Fale conosco",
    description: "Fale com a gente no WhatsApp para tirar dúvidas.",
    to: "/contato",
    keywords: "fale conosco whatsapp contato falar atendimento telefone ajuda",
  },
  {
    title: "Termos de Uso",
    description: "As regras para comprar na loja: pedido, pagamento, frete e acompanhamento.",
    to: "/termos",
    keywords: "termos uso regras comprar condicoes",
  },
  {
    title: "Política de Privacidade",
    description: "Como a loja usa os dados informados no checkout.",
    to: "/privacidade",
    keywords: "privacidade dados pessoais lgpd",
  },
  {
    title: "Política de Troca e Devolução",
    description: "Como pedir a troca ou a devolução de um pedido.",
    to: "/troca",
    keywords: "troca devolucao devolver arrependimento defeito",
  },
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Um termo casa quando aparece no texto — ou a forma no singular dele. */
function termMatches(term: string, haystack: string): boolean {
  if (haystack.includes(term)) return true;
  const singular = term.endsWith("s") ? term.slice(0, -1) : term;
  return singular !== term && haystack.includes(singular);
}

/**
 * Busca no índice do site. Todos os termos digitados precisam casar
 * (título, descrição ou palavras-chave). Quem casa no título aparece
 * primeiro; o resto mantém a ordem do índice. No máximo `limit`
 * resultados (padrão 6).
 */
export function searchSite(query: string, limit = 6): SiteSearchResult[] {
  const terms = normalize(query.trim())
    .split(/\s+/)
    .filter((term) => term.length >= 2);
  if (terms.length === 0) return [];

  return SITE_SEARCH_INDEX.map((item, index) => {
    const title = normalize(item.title);
    const haystack = normalize(`${item.title} ${item.description} ${item.keywords}`);
    if (!terms.every((term) => termMatches(term, haystack))) return null;
    const titleMatch = terms.every((term) => termMatches(term, title));
    return { item, score: titleMatch ? 2 : 1, index };
  })
    .filter(
      (entry): entry is { item: SiteSearchResult; score: number; index: number } => entry !== null,
    )
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.item);
}
