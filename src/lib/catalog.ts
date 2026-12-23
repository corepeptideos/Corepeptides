// Catalog access layer. Components read products only through these functions,
// so swapping the static data for database queries later touches this file alone.
import { products, type Product } from "@/data/products";
import { categories, type CategoryId } from "@/data/categories";

export function getAllProducts(): Product[] {
  return products;
}

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getProductById(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

export function getFeaturedProducts(): Product[] {
  return products.filter((p) => p.featured);
}

export function getKits(): Product[] {
  return products.filter((p) => p.tags.includes("kit"));
}

export function countByCategory(id: CategoryId): number {
  return products.filter((p) => p.categoryId === id).length;
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function searchProducts(query: string, categoryId?: string): Product[] {
  const q = normalize(query.trim());
  const validCategory = categories.some((c) => c.id === categoryId) ? categoryId : undefined;
  return products.filter((p) => {
    if (validCategory && p.categoryId !== validCategory) return false;
    if (!q) return true;
    const haystack = normalize(
      [p.name, p.amount, p.summary, p.specs.form].join(" "),
    );
    return haystack.includes(q);
  });
}

export function getRelatedProducts(product: Product, limit = 3): Product[] {
  return products
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, limit);
}
