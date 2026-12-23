import vialAsset from "@/assets/vial.png";
import { productPhotos } from "@/data/product-photos";
import type { Product } from "@/data/products";

const vial = vialAsset;

export function productImage(product: Pick<Product, "slug">): string {
  return productPhotos[product.slug] ?? vial;
}
