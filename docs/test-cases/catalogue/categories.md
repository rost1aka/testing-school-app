# GET /categories

Source of truth: `apps/api/test/api/domain/catalogue/categories.api.spec.ts`

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| CATG-01 | Two categories, created Tools then Paper | 200; Paper before Tools (name order), each with id, slug and name | |
