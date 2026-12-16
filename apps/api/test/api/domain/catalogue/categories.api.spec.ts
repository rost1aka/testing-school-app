import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import type { CategoryDto } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { createCategory } from "@test/api/state/catalogue.state";

// Source of truth for docs/test-cases/catalogue/categories.md
describe("GET /categories", () => {
  test("CATG-01: lists the categories in name order", async () => {
    const tag = randomUUID().slice(0, 8);
    const tools = await createCategory({ name: `${tag} Tools` });
    const paper = await createCategory({ name: `${tag} Paper` });
    const mine = [tools.id, paper.id];

    const res = await createApi().request<CategoryDto[]>({ method: "GET", url: "/categories" });

    expect(res.status).toBe(200);
    expect(res.body.filter((category) => mine.includes(category.id))).toEqual([
      { id: paper.id, slug: paper.slug, name: paper.name },
      { id: tools.id, slug: tools.slug, name: tools.name },
    ]);
  });
});
