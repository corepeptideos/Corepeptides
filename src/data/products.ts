import type { CategoryId } from "./categories";

/**
 * Product catalog. Shape mirrors a future `products` table, so this file can later be
 * replaced by database reads without changing the components.
 *
 * Rules for editing:
 * - Only fill `specs` fields with values verifiable in public references (PubChem, CAS).
 *   Show only the quantity per vial and product form on product pages.
 * - Never add purity percentages, lab results or benefits that are not documented.
 * - Prices are in BRL.
 */
export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";
export type ProductTag = "mais_vendido" | "novo" | "kit";

export type ProductSpecs = {
  form: string;
  purity?: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  amount: string;
  presentation: string;
  categoryId: CategoryId;
  price: number;
  wholesalePrice: number;
  stock: StockStatus;
  image: "vial" | "kit";
  tags: ProductTag[];
  featured: boolean;
  summary: string;
  description: string;
  specs: ProductSpecs;
  components?: string[];
  storage: string;
};

const LYO_STORAGE =
  "Orientação geral para peptídeos liofilizados: manter entre −20 °C e 2–8 °C, protegido da luz e da umidade.";
const LYO = "Pó liofilizado (pó branco) — necessita reconstituição antes do uso.";
const DRY_STORAGE = LYO_STORAGE;

type Input = Omit<Product, "id" | "storage" | "tags" | "featured" | "image" | "stock"> &
  Partial<Pick<Product, "storage" | "tags" | "featured" | "image" | "stock">>;

function p(input: Input): Product {
  return {
    id: input.slug,
    storage: LYO_STORAGE,
    tags: [],
    featured: false,
    image: "vial",
    stock: "in_stock",
    ...input,
  };
}

export const products: Product[] = [
  // Metabolismo
  p({
    slug: "tirzepatida-30mg",
    name: "Tirzepatida / Mounjaro",
    amount: "30 mg",
    presentation: "Frasco 3 mL",
    categoryId: "emagrecedores",
    price: 399.99,
    wholesalePrice: 179.99,
    featured: true,
    summary: "Diminui a fome e a vontade de comer e aumenta a saciedade.",
    description:
      "Diminui a fome e a vontade de comer, aumenta a saciedade e auxilia na perda de peso e de gordura corporal, além de melhorar o controle do açúcar no sangue.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "retatrutida-30mg",
    name: "Retatrutida",
    amount: "30 mg",
    presentation: "Frasco 3 mL",
    categoryId: "emagrecedores",
    price: 399.99,
    wholesalePrice: 179.99,
    featured: true,
    summary: "Aumento do gasto de energia mesmo em repouso e perda expressiva de peso.",
    description:
      "Aumento do gasto de energia mesmo em repouso e perda expressiva de peso, atuando na gordura visceral profunda, além de ajudar no controle da glicose.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "fragmento-hgh-176-191-5mg",
    name: "Fragmento de HGH 176-191",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "emagrecedores",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda o corpo a utilizar a gordura armazenada como energia.",
    description:
      "Ajuda o corpo a utilizar a gordura armazenada como energia, sendo utilizado para a queima de gordura localizada.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "aod-9604-5mg",
    name: "AOD-9604",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "emagrecedores",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda o corpo a utilizar a gordura armazenada como energia.",
    description:
      "Ajuda o corpo a utilizar a gordura armazenada como energia, auxiliando na redução de gordura corporal e na melhora da definição dos músculos.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "aicar-50mg",
    name: "AICAR",
    amount: "50 mg",
    presentation: "Frasco 2 mL",
    categoryId: "energia-disposicao",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Análogo de nucleosídeo, ativador indireto da AMPK.",
    description:
      "Análogo de nucleosídeo utilizado em pesquisa como ativador indireto da AMPK, mimético do exercício físico.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "slu-pp-332-injetavel-10mg",
    name: "SLU-PP-332 injetável",
    amount: "10 mg",
    presentation: "Frasco 2 mL",
    categoryId: "energia-disposicao",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Aumento de resistência e diminuição do cansaço durante o exercício.",
    description:
      "Aumento de resistência, diminui o cansaço durante o exercício físico, eleva o gasto de energia e favorece a redução de gordura corporal, com aumento de disposição durante o dia.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "slu-pp-332-comprimidos",
    name: "SLU-PP-332 em comprimidos",
    amount: "1.000 mcg por comprimido",
    presentation: "50 comprimidos",
    categoryId: "energia-disposicao",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Aumento de resistência e diminuição do cansaço durante o exercício.",
    description:
      "Aumento de resistência, diminui o cansaço durante o exercício físico, eleva o gasto de energia e favorece a redução de gordura corporal, com aumento de disposição durante o dia.",
    specs: { form: "Comprimidos", purity: "> 99%" },
    storage: DRY_STORAGE,
  }),
  p({
    slug: "slu-pp-332-sublingual",
    name: "SLU-PP-332 sublingual",
    amount: "1.000 mcg/mL",
    presentation: "Frasco 30 mL",
    categoryId: "energia-disposicao",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Aumento de resistência e diminuição do cansaço durante o exercício.",
    description:
      "Aumento de resistência, diminui o cansaço durante o exercício físico, eleva o gasto de energia e favorece a redução de gordura corporal, com aumento de disposição durante o dia.",
    specs: { form: "Solução sublingual", purity: "> 99%" },
    storage: DRY_STORAGE,
  }),
  p({
    slug: "5-amino-1mq-50mg",
    name: "5-Amino-1MQ",
    amount: "50 mg",
    presentation: "Frasco 2 mL",
    categoryId: "emagrecedores",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda o corpo a utilizar melhor a gordura como energia.",
    description:
      "Ajuda o corpo a utilizar melhor a gordura como energia, podendo favorecer a redução de gordura corporal e melhorar o metabolismo, favorecendo o aumento de energia durante o dia.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "mots-c-10mg",
    name: "MOTS-C",
    amount: "10 mg",
    presentation: "Frasco 2 mL",
    categoryId: "energia-disposicao",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ganho de disposição para treinar e melhora da resistência.",
    description:
      "Ganho de disposição para treinar e melhora da resistência, podendo treinar mais sem cansar, além de ajudar o metabolismo a funcionar melhor, especialmente no controle da glicose.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "cbl-514-10mg",
    name: "CBL-514",
    amount: "10 mg",
    presentation: "Frasco",
    categoryId: "emagrecedores",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Queima de gordura na região aplicada (localizada).",
    description:
      "Queima gordura na região aplicada (localizada), melhora o contorno corporal e ajuda a deixar a pele mais uniforme na região tratada.",
    specs: { form: LYO, purity: "> 99%" },
  }),

  // Reparo tecidual
  p({
    slug: "bpc-157-5mg",
    name: "BPC-157",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "recuperacao-lesoes",
    price: 179.99,
    wholesalePrice: 99.99,
    featured: true,
    summary: "Ajuda na recuperação de músculos, tendões e ligamentos.",
    description:
      "Ajuda na recuperação de músculos, tendões e ligamentos, favorece a cicatrização e pode contribuir para a recuperação do estômago e intestino.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "tb-500-5mg",
    name: "TB-500",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "recuperacao-lesoes",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda a acelerar a recuperação de lesões, músculos, tendões e ligamentos.",
    description:
      "Ajuda a acelerar a recuperação de lesões, músculos, tendões e ligamentos, além de favorecer a cicatrização e reduzir o tempo de recuperação física.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "bpc-157-tb-500",
    name: "BPC-157 + TB-500",
    amount: "5 mg + 5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "recuperacao-lesoes",
    price: 299.99,
    wholesalePrice: 159.99,
    tags: ["kit"],
    summary: "Combinação voltada à recuperação dos tecidos e à cicatrização.",
    description:
      "Combinação voltada à recuperação dos tecidos, ajudando na cicatrização e na recuperação de músculos, tendões e ligamentos.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "glow-70mg",
    name: "GLOW",
    amount: "70 mg",
    presentation: "GHK-Cu + BPC-157 + TB-500",
    categoryId: "recuperacao-lesoes",
    price: 299.99,
    wholesalePrice: 159.99,
    tags: ["kit"],
    summary: "Combinação de GHK-Cu, BPC-157 e TB-500 (50 mg + 10 mg + 10 mg).",
    description:
      "Combinação de peptídeos regeneradores (GHK-Cu 50 mg, BPC-157 10 mg e TB-500 10 mg) voltada à recuperação da pele, dos tendões, de lesões e de inflamações musculares.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "klow-80mg",
    name: "KLOW",
    amount: "80 mg",
    presentation: "GHK-Cu + BPC-157 + TB-500 + KPV",
    categoryId: "recuperacao-lesoes",
    price: 299.99,
    wholesalePrice: 159.99,
    tags: ["kit"],
    summary: "Combinação de GHK-Cu, BPC-157, TB-500 e KPV (50 mg + 10 mg + 10 mg + 10 mg).",
    description:
      "Combinação de peptídeos regeneradores (GHK-Cu 50 mg, BPC-157 10 mg, TB-500 10 mg e KPV 10 mg) voltada à recuperação da pele, dos tendões, de lesões e de inflamações musculares, além de acelerar a recuperação dos tecidos e proteger e recuperar a parede do intestino.",
    specs: { form: LYO, purity: "> 99%" },
  }),

  // Eixo GH / IGF-1
  p({
    slug: "gh-somatropina-100ui",
    name: "GH / Somatropina",
    amount: "100 UI",
    presentation: "Frasco",
    categoryId: "massa-muscular",
    price: 599.99,
    wholesalePrice: 399.99,
    featured: true,
    summary: "Hormônio do crescimento humano recombinante.",
    description:
      "Hormônio do crescimento humano recombinante, utilizado como medicamento de prescrição em deficiências hormonais e outras indicações clínicas, indicado para ganho de massa muscular em homens e mulheres.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "ipamorelin-5mg",
    name: "Ipamorelin",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "recuperacao-lesoes",
    price: 179.99,
    wholesalePrice: 99.99,
    featured: true,
    summary: "Favorece um sono mais reparador e acelera a recuperação após os treinos.",
    description:
      "Favorece um sono mais reparador, acelera a recuperação após os treinos, auxilia na preservação da massa magra e favorece a queima de gordura.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "cjc-1295-sem-dac-5mg",
    name: "CJC-1295 sem DAC",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "massa-muscular",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda na recuperação após os treinos e no ganho de massa muscular.",
    description:
      "Peptídeo que ajuda na recuperação após os treinos, na manutenção e no aumento de massa muscular, além de auxiliar na redução de gordura, usado por homens e mulheres.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "tesamorelin-5mg",
    name: "Tesamorelin",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "emagrecedores",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda a reduzir a gordura abdominal profunda.",
    description:
      "Ajuda principalmente a reduzir a gordura abdominal profunda, deixando a cintura mais definida, enquanto mantém a massa muscular.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "ghrp-2-5mg",
    name: "GHRP-2",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "recuperacao-lesoes",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Agonista do receptor da grelina estudado por estimular o GH.",
    description:
      "Agonista do receptor da grelina estudado por estimular o GH. Pode aumentar o apetite, apresentar melhora do sono e favorecer a queima de gordura.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "ghrp-6-5mg",
    name: "GHRP-6",
    amount: "5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "recuperacao-lesoes",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Agonista do receptor da grelina estudado por estimular o GH.",
    description:
      "Agonista do receptor da grelina estudado por estimular o GH. Pode aumentar o apetite, apresentar melhora do sono e favorecer a queima de gordura.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "cjc-1295-ipamorelina",
    name: "CJC-1295 + Ipamorelina",
    amount: "5 mg + 5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "massa-muscular",
    price: 299.99,
    wholesalePrice: 159.99,
    tags: ["kit"],
    summary: "Quando combinados, aumento expressivo de ganhos musculares.",
    description:
      "Quando combinados, têm aumento expressivo de ganhos musculares, tanto em homens quanto em mulheres.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "ghrp-2-ghrp-6",
    name: "GHRP-2 + GHRP-6",
    amount: "5 mg + 5 mg",
    presentation: "Frasco 2 mL",
    categoryId: "recuperacao-lesoes",
    price: 299.99,
    wholesalePrice: 159.99,
    tags: ["kit"],
    summary: "Combinação de agonistas do receptor da grelina estudados por estimular o GH.",
    description:
      "Combinação de agonistas do receptor da grelina estudados por estimular o GH. Pode aumentar o apetite e apresentar melhora do sono e do metabolismo.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "igf-1-lr3-5mg",
    name: "IGF-1 LR3",
    amount: "1 mg",
    presentation: "Frasco",
    categoryId: "massa-muscular",
    price: 299.99,
    wholesalePrice: 199.99,
    summary: "Análogo de fator de crescimento, favorece a recuperação muscular.",
    description:
      "Análogo de fator de crescimento com aumento expressivo no ganho de massa muscular, que favorece a recuperação muscular, usado por homens e mulheres.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "ace-031-5mg",
    name: "ACE-031",
    amount: "5 mg",
    presentation: "Frasco",
    categoryId: "massa-muscular",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Bloqueia a miostatina e aumenta a massa muscular.",
    description:
      "Serve para bloquear a miostatina e aumentar a massa muscular. Em estudos demonstrou capacidade de elevar rapidamente o ganho muscular, usado por homens e mulheres.",
    specs: { form: LYO, purity: "> 99%" },
  }),

  // Neuropeptídeos
  p({
    slug: "selank-10mg",
    name: "Selank",
    amount: "10 mg",
    presentation: "Frasco 2 mL",
    categoryId: "foco-bem-estar",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Atua no sistema nervoso central para reduzir a ansiedade e modular o estresse.",
    description:
      "Atua no sistema nervoso central para reduzir a ansiedade, modular o estresse e melhorar a clareza mental.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "semax-10mg",
    name: "Semax",
    amount: "10 mg",
    presentation: "Frasco 2 mL",
    categoryId: "foco-bem-estar",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda na atenção, no aprendizado e na clareza mental.",
    description:
      "Estimula a mente: ajuda na atenção, no aprendizado e na clareza mental, principalmente em momentos de muito cansaço ou estresse. Atua no cérebro para melhorar o foco, aumentar a memória e proteger os neurônios.",
    specs: { form: LYO, purity: "> 99%" },
  }),

  // Longevidade
  p({
    slug: "epitalon-25mg",
    name: "Epitalon",
    amount: "25 mg",
    presentation: "Frasco 2 mL",
    categoryId: "pele-cabelo-envelhecimento",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda a manter as células jovens e ativas por mais tempo.",
    description:
      "Ajuda a manter as células jovens e ativas por mais tempo, reduzindo a velocidade do envelhecimento biológico. Favorece um sono mais profundo e regulado, o que melhora a disposição diária e a recuperação geral do organismo.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "ss-31-elamipretida-10mg",
    name: "SS-31 / Elamipretida",
    amount: "10 mg",
    presentation: "Frasco 2 mL",
    categoryId: "energia-disposicao",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Mais energia para as células e proteção contra o envelhecimento celular.",
    description:
      "Mais energia para as células, melhora da disposição, auxílio na recuperação muscular, suporte à saúde do coração e ajuda na proteção contra o envelhecimento celular.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "nad-1000mg",
    name: "NAD+",
    amount: "1000 mg",
    presentation: "Frasco 2 mL",
    categoryId: "energia-disposicao",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda na produção de energia e no funcionamento saudável das células.",
    description:
      "Ajuda na produção de energia, melhora a disposição, favorece a recuperação e contribui para o funcionamento saudável das células, fazendo o corpo funcionar de forma mais uniforme e eficiente.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "ghk-cu-50mg",
    name: "GHK-Cu",
    amount: "50 mg",
    presentation: "Frasco 3 mL",
    categoryId: "pele-cabelo-envelhecimento",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda na produção de colágeno e na firmeza e elasticidade da pele.",
    description:
      "Ajuda na produção de colágeno, melhora a firmeza e a elasticidade da pele, reduz linhas finas e rugas, auxilia na cicatrização e deixa a pele com aparência mais jovem, bonita e saudável.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "ghk-cu-serum",
    name: "GHK-Cu sérum",
    amount: "10% · 1,2 mg/mL",
    presentation: "Frasco 30 mL com conta-gotas",
    categoryId: "pele-cabelo-envelhecimento",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda na produção de colágeno e na firmeza e elasticidade da pele.",
    description:
      "Ajuda na produção de colágeno, melhora a firmeza e a elasticidade da pele, reduz linhas finas e rugas, auxilia na cicatrização e deixa a pele com aparência mais jovem, bonita e saudável. Acompanha conta-gotas.",
    specs: { form: "Sérum tópico", purity: "> 99%" },
    storage: DRY_STORAGE,
  }),
  p({
    slug: "ahk-cu-50mg",
    name: "AHK-Cu",
    amount: "50 mg",
    presentation: "Frasco 3 mL",
    categoryId: "pele-cabelo-envelhecimento",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Ajuda no crescimento e fortalecimento dos cabelos.",
    description:
      "Ajuda no crescimento e fortalecimento dos cabelos, reduz a queda, melhora a saúde do couro cabeludo e favorece fios mais grossos e resistentes.",
    specs: { form: LYO, purity: "> 99%" },
  }),

  // Melanocortinas e eixo reprodutivo
  p({
    slug: "pt-141-10mg",
    name: "PT-141 / Bremelanotida",
    amount: "10 mg",
    presentation: "Frasco 2 mL",
    categoryId: "desejo-hormonios-apoio",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Aumento do desejo sexual e da excitação, em homens e mulheres.",
    description: "Aumento do desejo sexual e da excitação, tanto para homens quanto para mulheres.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "kisspeptina-10mg",
    name: "Kisspeptina",
    amount: "10 mg",
    presentation: "Frasco 2 mL",
    categoryId: "desejo-hormonios-apoio",
    price: 179.99,
    wholesalePrice: 99.99,
    summary: "Estimula a hipófise a liberar LH e FSH.",
    description:
      "Peptídeo do eixo reprodutivo: estimula a hipófise a liberar os hormônios LH e FSH na corrente sanguínea, levando os testículos a produzirem testosterona e os ovários a produzirem estradiol.",
    specs: { form: LYO, purity: "> 99%" },
  }),
  p({
    slug: "Durateston/Sustanon-250mg",
    name: "Durateston / Sustanon",
    amount: "250 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 175.00,
    wholesalePrice: 100.00,
    summary: "Mistura de 4 ésteres de testosterona para reposição e ganho de massa.",
    description:
      "Durateston (Sustanon) é uma mistura de quatro ésteres de testosterona (propionato, fenilpropionato, isocaproato e decanoato). A testosterona é o hormônio sexual masculino natural, usada para reposição hormonal e como base para ganho e manutenção de massa muscular, com liberação prolongada pelos diferentes ésteres.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
  p({
    slug: "Enantato-de-Testosterona-250mg",
    name: "Enantato de Testosterona",
    amount: "250 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 175.00,
    wholesalePrice: 100.00,
    summary: "Testosterona para reposição e ganho de massa muscular.",
    description:
      "Enantato de testosterona é um éster de testosterona de liberação intermediária, um dos mais usados para reposição hormonal e como base de ciclos. Serve para repor a testosterona natural e apoiar ganho e manutenção de massa muscular, força e recuperação.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
   p({
    slug: "Cipíonato-de-Testosterona-250mg",
    name: "Cipíonato de Testosterona",
    amount: "250 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 175.00,
    wholesalePrice: 100.00,
    summary: "Testosterona de liberação prolongada para reposição e ganho de massa.",
    description:
      "Cipionato de testosterona é um éster de testosterona de liberação prolongada, muito usado para reposição hormonal e como base de ciclos. Serve para manter os níveis de testosterona estáveis, apoiando ganho e manutenção de massa muscular, força e disposição.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
  p({
    slug: "Propionato-de-Testosterona-100mg",
    name: "Propionato de Testosterona",
    amount: "100 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 145.00,
    wholesalePrice: 100.00,
    summary: "Testosterona de ação rápida para reposição e definição.",
    description:
      "Propionato de testosterona é um éster de testosterona de ação rápida e curta duração. É usado para reposição hormonal e em fases de definição, quando se quer controle rápido dos níveis de testosterona, apoiando manutenção de massa muscular e força.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
  p({
    slug: "Masteron-100mg",
    name: "Masteron",
    amount: "100 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 185.00,
    wholesalePrice: 100.00,
    summary: "Para secar e dar dureza e definição ao músculo.",
    description:
      "Masteron (drostanolona) é um anabolizante derivado do DHT, usado para secar e preservar a massa muscular em fase de definição. Não aromatiza e dá dureza, densidade e definição ao músculo, com efeito antiestrogênico leve.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
  p({
    slug: "Trembolona Enantato-100mg",
    name: "Trembolona Enantato",
    amount: "100 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 185.00,
    wholesalePrice: 100.00,
    summary: "Para recomposição corporal, força e preservação de massa no cutting.",
    description:
      "Trembolona enantato é um dos anabolizantes mais potentes, usado para recomposição corporal: preserva a massa muscular em déficit calórico, aumenta a força e melhora o aproveitamento dos nutrientes. O éster enantato libera a substância por mais tempo.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
   p({
    slug: "Trembolona Acetato-100mg",
    name: "Trembolona Acetato",
    amount: "100 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 185.00,
    wholesalePrice: 100.00,
    summary: "Para recomposição corporal, força e preservação de massa no cutting.",
    description:
      "Trembolona acetato é um dos anabolizantes mais potentes, usado para recomposição corporal: preserva a massa muscular em déficit calórico, aumenta a força e melhora o aproveitamento dos nutrientes. O éster acetato tem ação mais rápida que o enantato.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
     p({
    slug: "NPP (Deca Fenyl)-200mg",
    name: "NPP (Deca Fenyl)",
    amount: "200 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 175.00,
    wholesalePrice: 100.00,
    summary: "Nandrolona de ação mais rápida para massa, força e alívio articular.",
    description:
      "NPP (fenilpropionato de nandrolona) é a versão de ação mais rápida da nandrolona, usada para ganho de massa muscular, força e recuperação, com menos retenção de líquido que a deca tradicional. Também é conhecida pelo alívio de dores articulares.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
     p({
    slug: "Nandrona Decanoato-200mg",
    name: "Nandrona Decanoato",
    amount: "200 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 175.00,
    wholesalePrice: 100.00,
    summary: "Para massa, força e recuperação, com alívio articular.",
    description:
      "Nandrolona decanoato (Deca) é um anabolizante injetável de ação prolongada, usado para ganho de massa muscular, força e recuperação. É conhecido também pelo alívio de dores articulares e pela recuperação de tecidos.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
      p({
    slug: "Boldenona-200mg",
    name: "Boldenona",
    amount: "200 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 175.00,
    wholesalePrice: 100.00,
    summary: "Para ganho lento e limpo de massa no bulking.",
    description:
      "Boldenona é um anabolizante injetável de ação prolongada, usado para ganho de massa muscular lento e mais limpo no bulking, com pouca retenção de líquido. Também aumenta a produção de glóbulos vermelhos e o apetite.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
     p({
    slug: "Primabolan-100mg",
    name: "Primabolan",
    amount: "100 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 300.00,
    wholesalePrice: 120.00,
    summary: "Para ganho limpo e definição, preservando a massa muscular.",
    description:
      "Primobolan injetável (metenolona) é um anabolizante suave, usado para ganho de massa muscular limpo e para preservar o músculo em fase de definição. Não aromatiza, retém pouca água e é conhecido pelo aspecto seco e definido.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
   p({
    slug: "Dihidro-Boldenona (DHB)-100mg",
    name: "Dihidro-Boldenona (DHB)",
    amount: "100 mg",
    presentation: "Frasco 10 mL",
    categoryId: "massa-muscular",
    price: 185.00,
    wholesalePrice: 100.00,
    summary: "Para massa magra seca, força e definição, sem retenção.",
    description:
      "Dihidro-boldenona (DHB) é um derivado da boldenona usado para ganho de massa muscular magra e força, com ganhos secos e densos. Não se converte em estrogênio, por isso retém pouca água e dá um aspecto mais definido.",
    specs: { form: "Solução injetável", purity: "> 99%" },
  }),
  p({
    slug: "Hemogenin-50mg",
    name: "Hemogenin",
    amount: "50 mg",
    presentation: "30 comprimidos",
    categoryId: "massa-muscular",
    price: 145.00,
    wholesalePrice: 70.00,
    summary: "Para ganho rápido de massa e força.",
    description:
      "Hemogenin (oximetolona) é um anabolizante oral potente, usado para ganho rápido de massa muscular e força. É conhecido pelo aumento de força em curto prazo e pelo estímulo à produção de glóbulos vermelhos.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
   p({
    slug: "Hemogenin-10mg",
    name: "Hemogenin",
    amount: "10 mg",
    presentation: "100 comprimidos",
    categoryId: "massa-muscular",
    price: 145.00,
    wholesalePrice: 70.00,
    summary: "Para ganho rápido de massa e força.",
    description:
      "Hemogenin (oximetolona) é um anabolizante oral potente, usado para ganho rápido de massa muscular e força. É conhecido pelo aumento de força em curto prazo e pelo estímulo à produção de glóbulos vermelhos.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Stanazolol-10mg",
    name: "Stanazolol",
    amount: "10 mg",
    presentation: "100 comprimidos",
    categoryId: "massa-muscular",
    price: 145.00,
    wholesalePrice: 70.00,
    summary: "Para definição, dureza e vascularização no cutting.",
    description:
      "Stanozolol (Winstrol) é um anabolizante usado para definição: preserva a massa muscular em déficit calórico e dá dureza, definição e vascularização ao músculo, com pouca retenção de água.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Dianabol-10mg",
    name: "Dianabol",
    amount: "10 mg",
    presentation: "100 comprimidos",
    categoryId: "massa-muscular",
    price: 145.00,
    wholesalePrice: 70.00,
    summary: "Para ganho rápido de massa e força no início do ciclo.",
    description:
      "Dianabol (metandrostenolona) é um anabolizante oral usado para ganho rápido de massa muscular e força, geralmente no início do ciclo. Aumenta a síntese de proteína e a recuperação, com ganho de volume.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
    p({
    slug: "Oxadrolona-10mg",
    name: "Oxadrolona",
    amount: "10 mg",
    presentation: "100 comprimidos",
    categoryId: "massa-muscular",
    price: 145.00,
    wholesalePrice: 70.00,
    summary: "Para massa magra, força e definição, sem retenção.",
    description:
      "Oxandrolona (Anavar) é um anabolizante oral suave, usado para ganho de massa muscular magra, força e definição, com pouca retenção de água. É muito usada para preservar o músculo em fase de cutting.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
    p({
    slug: "Oxadrolona-5mg",
    name: "Oxadrolona",
    amount: "5 mg",
    presentation: "100 comprimidos",
    categoryId: "massa-muscular",
    price: 145.00,
    wholesalePrice: 70.00,
    summary: "Para massa magra, força e definição, sem retenção.",
    description:
      "Oxandrolona (Anavar) é um anabolizante oral suave, usado para ganho de massa muscular magra, força e definição, com pouca retenção de água. É muito usada para preservar o músculo em fase de cutting.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Oxadrolona-20mg",
    name: "Oxadrolona",
    amount: "20 mg",
    presentation: "100 comprimidos",
    categoryId: "massa-muscular",
    price: 300.00,
    wholesalePrice: 70.00,
    summary: "Para massa magra, força e definição, sem retenção.",
    description:
      "Oxandrolona (Anavar) é um anabolizante oral suave, usado para ganho de massa muscular magra, força e definição, com pouca retenção de água. É muito usada para preservar o músculo em fase de cutting.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Primabolan-10mg",
    name: "Primabolan",
    amount: "10 mg",
    presentation: "100 comprimidos",
    categoryId: "massa-muscular",
    price: 300.00,
    wholesalePrice: 120.00,
    summary: "Para ganho limpo e definição, preservando a massa muscular.",
    description:
      "Primobolan oral (metenolona) é a versão em comprimido do Primobolan, usada para ganho de massa muscular limpo e para preservar o músculo em fase de definição. É suave, não aromatiza e retém pouca água.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Testo Oral-20mg",
    name: "Testo Oral",
    amount: "20 mg",
    presentation: "100 comprimidos",
    categoryId: "massa-muscular",
    price: 175.00,
    wholesalePrice: 70.00,
    summary: "Testosterona oral para reposição hormonal.",
    description:
      "Testo Oral é a testosterona em comprimido, usada para reposição hormonal. Serve para repor a testosterona natural, apoiando manutenção de massa muscular, força, disposição e libido.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "MK677-12,5mg",
    name: "MK677",
    amount: "12,5 mg",
    presentation: "60 comprimidos",
    categoryId: "massa-muscular",
    price: 220.00,
    wholesalePrice: 70.00,
    summary: "Estimula GH e IGF-1 para massa magra, recuperação e sono.",
    description:
      "MK677 (ibutamoren) é um secretagogo do hormônio do crescimento: estimula a liberação natural de GH e IGF-1. É usado para ganho de massa muscular magra, recuperação muscular, melhora do sono e aumento do apetite.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
   p({
    slug: "Anastrozol-1mg",
    name: "Anastrozol",
    amount: "1 mg",
    presentation: "30 comprimidos",
    categoryId: "desejo-hormonios-apoio",
    price: 110.00,
    wholesalePrice: 70.00,
    summary: "Inibidor de aromatase para controlar o estrogênio.",
    description:
      "Anastrozol é um inibidor da aromatase: reduz a conversão de testosterona em estrogênio. É usado para controlar o estradiol, prevenindo retenção de líquido e ginecomastia.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Tamoxifeno-20mg",
    name: "Tamoxifeno",
    amount: "20 mg",
    presentation: "30 comprimidos",
    categoryId: "desejo-hormonios-apoio",
    price: 100.00,
    wholesalePrice: 70.00,
    summary: "Bloqueia o estrogênio e ajuda na recuperação hormonal.",
    description:
      "Tamoxifeno é um modulador seletivo do receptor de estrogênio (SERM): bloqueia a ação do estrogênio no tecido mamário, ajudando a prevenir e tratar a ginecomastia, e estimula a recuperação da produção natural de testosterona após o ciclo.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "T3 T4-35mcg",
    name: "T3 T4",
    amount: "35 mcg",
    presentation: "30 comprimidos",
    categoryId: "emagrecedores",
    price: 150.00,
    wholesalePrice: 70.00,
    summary: "Acelera o metabolismo e a queima de gordura.",
    description:
      "T3 e T4 são os hormônios da tireoide, usados para acelerar o metabolismo e aumentar a lipólise (queima de gordura). São usados em fase de definição para ajudar na perda de gordura e na definição muscular.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Ritalina-10mg",
    name: "Ritalina",
    amount: "10 mg",
    presentation: "30 comprimidos",
    categoryId: "foco-bem-estar",
    price: 140.00,
    wholesalePrice: 70.00,
    summary: "Para foco, atenção e concentração.",
    description:
      "Ritalina (metilfenidato) é um estimulante do sistema nervoso central usado no tratamento de TDAH e narcolepsia. Melhora o foco, a atenção e a concentração, além de reduzir a sonolência diurna excessiva.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Roacutan-20mg",
    name: "Roacutan",
    amount: "20 mg",
    presentation: "30 comprimidos",
    categoryId: "pele-cabelo-envelhecimento",
    price: 230.00,
    wholesalePrice: 70.00,
    summary: "Para tratamento de acne grave e saúde da pele.",
    description:
      "Roacutan (isotretinoína) é usado no tratamento de acne grave e resistente. Age reduzindo a produção de oleosidade da pele e a inflamação das glândulas sebáceas.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Carbegolina-0,5mg",
    name: "Carbegolina",
    amount: "0,5 mg",
    presentation: "8 comprimidos",
    categoryId: "desejo-hormonios-apoio",
    price: 200.00,
    wholesalePrice: 70.00,
    summary: "Controla a prolactina e ajuda na libido.",
    description:
      "Cabergolina é um agonista da dopamina usado para controlar a prolactina. É usada quando a prolactina está alta, ajudando na libido e na função sexual, e no manejo de efeitos de compostos que elevam a prolactina.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),
  p({
    slug: "Clembuterol Liquido-40mcg",
    name: "Clembuterol Liquido",
    amount: "40 mcg",
    presentation: "100 mL",
    categoryId: "emagrecedores",
    price: 130.00,
    wholesalePrice: 70.00,
    summary: "Termogênico para acelerar o metabolismo e a queima de gordura.",
    description:
      "Clembuterol é um broncodilatador com efeito termogênico, usado para acelerar o metabolismo e a queima de gordura em fase de definição. Também ajuda a preservar a massa muscular durante o emagrecimento.",
    specs: { form: "Líquido", purity: "> 99%" },
  }),
  p({
    slug: "Clembuterol Comprimido-40mcg",
    name: "Clembuterol Comprimido",
    amount: "40 mcg",
    presentation: "50 comprimidos",
    categoryId: "emagrecedores",
    price: 170.00,
    wholesalePrice: 70.00,
    summary: "Termogênico para acelerar o metabolismo e a queima de gordura.",
    description:
      "Clembuterol é um broncodilatador com efeito termogênico, usado para acelerar o metabolismo e a queima de gordura em fase de definição. Também ajuda a preservar a massa muscular durante o emagrecimento.",
    specs: { form: "Comprimido", purity: "> 99%" },
  }),

];
