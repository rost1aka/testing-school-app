import { Category, Product } from "@prisma/client";
import { PrismaService } from "@src/prisma/prisma.service";
import { getService } from "@test/api/setup/app";

// Fallbacks that go straight to the database: the catalogue is only ever
// seeded (prisma/seed-catalogue.ts), the app has no service that writes it.

export interface NewProduct {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  discountPercent: number;
  stock: number;
  categoryIds: string[];
}

// native: no service creates a category.
export function insertCategory(input: { id: string; slug: string; name: string }): Promise<Category> {
  return getService(PrismaService).category.create({ data: input });
}

// native: no service deletes a category. Its product links cascade with it.
export async function deleteCategory(id: string): Promise<void> {
  await getService(PrismaService).category.deleteMany({ where: { id } });
}

// native: no service creates a product.
export function insertProduct(input: NewProduct): Promise<Product> {
  const { categoryIds, ...product } = input;
  return getService(PrismaService).product.create({
    data: {
      ...product,
      description: `${input.name} description`,
      imageUrl: "/product-placeholder.svg",
      categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
    },
  });
}

// native: no service deletes a product. Its category links and any cart lines holding it cascade with it.
export async function deleteProduct(id: string): Promise<void> {
  await getService(PrismaService).product.deleteMany({ where: { id } });
}
