import { randomUUID } from "node:crypto";
import { Category, Product } from "@prisma/client";
import { registerCleanup } from "@test/api/state/cleanup";
import { deleteCategory, deleteProduct, insertCategory, insertProduct } from "@test/api/state/sql/catalogue.sql";

const shortTag = () => randomUUID().slice(0, 8);

/** A category with a unique id and slug, so a list test can filter by it and see only its own products. */
export async function createCategory(overrides: { name?: string } = {}): Promise<Category> {
  const tag = shortTag();
  const category = await insertCategory({ id: `cat_${tag}`, slug: `cat-${tag}`, name: overrides.name ?? `Category ${tag}` });
  registerCleanup(`category ${category.id}`, () => deleteCategory(category.id));
  return category;
}

/**
 * Every field a catalogue assertion can depend on (the price, the sale, the
 * categories) is passed in rather than defaulted: a price the test did not
 * choose is a price it cannot justify asserting on.
 */
export async function createProduct(input: {
  name: string;
  priceCents: number;
  discountPercent?: number;
  stock?: number;
  categories?: Pick<Category, "id">[];
}): Promise<Product> {
  const tag = shortTag();
  const product = await insertProduct({
    id: `prd_${tag}`,
    slug: `prd-${tag}`,
    name: input.name,
    priceCents: input.priceCents,
    discountPercent: input.discountPercent ?? 0,
    stock: input.stock ?? 10,
    categoryIds: (input.categories ?? []).map((category) => category.id),
  });
  registerCleanup(`product ${product.id}`, () => deleteProduct(product.id));
  return product;
}
