export type CategoryId =
  | "emagrecedores"
  | "massa-muscular"
  | "recuperacao-lesoes"
  | "energia-disposicao"
  | "foco-bem-estar"
  | "pele-cabelo-envelhecimento"
  | "desejo-hormonios-apoio";

export type Category = {
  id: CategoryId;
  name: string;
  description: string;
  icon: "activity" | "layers" | "trending-up" | "brain" | "hourglass" | "sun" | "flask";
  informational?: boolean;
};

export const categories: Category[] = [
  {
    id: "emagrecedores",
    name: "Emagrecedores",
    description: "Perder peso e gordura, controlar a fome e afinar a cintura.",
    icon: "activity",
  },
  {
    id: "massa-muscular",
    name: "Massa muscular",
    description: "Ganhar massa e força.",
    icon: "trending-up",
  },
  {
    id: "recuperacao-lesoes",
    name: "Recuperação e lesões",
    description: "Recuperar músculo, tendão e lesão, e dormir melhor para recuperar.",
    icon: "layers",
  },
  {
    id: "energia-disposicao",
    name: "Energia e disposição",
    description: "Mais energia, resistência e disposição no dia e no treino.",
    icon: "sun",
  },
  {
    id: "foco-bem-estar",
    name: "Foco e bem-estar mental",
    description: "Foco, memória, calma e menos ansiedade e estresse.",
    icon: "brain",
  },
  {
    id: "pele-cabelo-envelhecimento",
    name: "Pele, cabelo e envelhecimento",
    description: "Pele mais firme, cabelo mais forte e envelhecimento mais lento.",
    icon: "hourglass",
  },
  {
    id: "desejo-hormonios-apoio",
    name: "Desejo, hormônios e apoio",
    description: "Desejo sexual, equilíbrio hormonal e apoio a quem já usa hormônio.",
    icon: "flask",
  },
];

export function getCategory(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}
