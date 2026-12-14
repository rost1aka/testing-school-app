import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import type { CataloguePageDto } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { createCategory, createProduct } from "@test/api/state/catalogue.state";

// Source of truth for docs/test-cases/catalogue/products.md
// The catalogue is global, so every test looks only at products it created:
// through a category of its own, a search term of its own, or its own ids.
const listProducts = (query: Record<string, string | number> = {}) =>
  createApi().request<CataloguePageDto>({ method: "GET", url: "/products", query });

const idsOf = (page: CataloguePageDto) => page.items.map((item) => item.id);

/** Twenty products named Item 01..Item 20 in a category of their own. */
async function twentyProducts() {
  const category = await createCategory();
  for (let index = 1; index <= 20; index += 1) {
    const label = String(index).padStart(2, "0");
    await createProduct({ name: `Item ${label}`, priceCents: 1000 + index, categories: [category] });
  }
  return category;
}

describe("GET /products", () => {
  describe("happy path", () => {
    test("PROD-01: describes a product with its price, its sale price and its categories", async () => {
      const tools = await createCategory({ name: "Tools" });
      const dock = await createProduct({
        name: "Docking station",
        priceCents: 1999,
        discountPercent: 25,
        stock: 4,
        categories: [tools],
      });

      const res = await listProducts({ category: tools.slug });

      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(1);
      expect(res.body.items[0]).toMatchObject({
        id: dock.id,
        slug: dock.slug,
        name: "Docking station",
        priceCents: 1999,
        discountPercent: 25,
        // 1999 cents less 25% (500 cents, rounded), worked out by hand.
        effectivePriceCents: 1499,
        stock: 4,
      });
      expect(res.body.items[0].categories).toEqual([{ id: tools.id, slug: tools.slug, name: "Tools" }]);
    });
  });

  describe("pagination", () => {
    test("PROD-02: the first page holds twelve products and states the total", async () => {
      const category = await twentyProducts();

      const res = await listProducts({ category: category.slug });

      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(12);
      expect(res.body.items[0].name).toBe("Item 01");
      expect(res.body).toMatchObject({ page: 1, pageSize: 12, total: 20, totalPages: 2 });
    });

    test("PROD-03: the second page holds the remaining eight", async () => {
      const category = await twentyProducts();

      const res = await listProducts({ category: category.slug, page: 2 });

      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(8);
      expect(res.body.items[0].name).toBe("Item 13");
      expect(res.body.page).toBe(2);
    });
  });

  describe("filters and sorting", () => {
    test("PROD-04: a search term matches names regardless of case", async () => {
      const tag = randomUUID().slice(0, 8);
      const blue = await createProduct({ name: `Blue notebook ${tag}`, priceCents: 500 });
      await createProduct({ name: `Red pen ${tag}`, priceCents: 300 });

      const res = await listProducts({ q: `BLUE NOTEBOOK ${tag.toUpperCase()}` });

      expect(res.status).toBe(200);
      expect(idsOf(res.body)).toEqual([blue.id]);
    });

    test("PROD-05: a category returns only its products, including ones in several categories", async () => {
      const tools = await createCategory();
      const paper = await createCategory();
      await createProduct({ name: "Hammer", priceCents: 900, categories: [tools] });
      const pad = await createProduct({ name: "Notepad", priceCents: 400, categories: [paper] });
      const ruler = await createProduct({ name: "Ruler", priceCents: 600, categories: [tools, paper] });

      const res = await listProducts({ category: paper.slug });

      expect(res.status).toBe(200);
      expect(idsOf(res.body).sort()).toEqual([pad.id, ruler.id].sort());
    });

    test("PROD-06: a price range keeps only the products inside it", async () => {
      const cheap = await createProduct({ name: "Cheap thing", priceCents: 500 });
      const mid = await createProduct({ name: "Middling thing", priceCents: 1500 });
      const dear = await createProduct({ name: "Dear thing", priceCents: 5000 });
      const mine = [cheap.id, mid.id, dear.id];

      const res = await listProducts({ minPrice: 1000, maxPrice: 3000 });

      expect(res.status).toBe(200);
      expect(idsOf(res.body).filter((id) => mine.includes(id))).toEqual([mid.id]);
    });

    test("PROD-07: sort=price_desc puts the most expensive first", async () => {
      const category = await createCategory();
      await createProduct({ name: "Aaa", priceCents: 1250, categories: [category] });
      await createProduct({ name: "Bbb", priceCents: 1899, categories: [category] });
      await createProduct({ name: "Ccc", priceCents: 1499, categories: [category] });

      const res = await listProducts({ category: category.slug, sort: "price_desc" });

      expect(res.status).toBe(200);
      expect(res.body.items.map((item) => item.priceCents)).toEqual([1899, 1499, 1250]);
    });
  });

  describe("validation", () => {
    test("PROD-08: a page number below one returns 400", async () => {
      const res = await createApi().request<{ code: string; fieldErrors: Record<string, string[]> }>({
        method: "GET",
        url: "/products",
        query: { page: 0 },
      });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("VALIDATION_FAILED");
      expect(res.body.fieldErrors.page).toEqual(["Page must be at least 1"]);
    });
  });
});
