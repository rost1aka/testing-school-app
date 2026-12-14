# GET /products

Source of truth: `apps/api/test/api/domain/catalogue/products.api.spec.ts`

The catalogue is global, so each test looks only at products it created (its own category, search term or ids).

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| PROD-01 | One product at 1999 cents, 25% off, in one category | 200; all product fields, `effectivePriceCents` 1499, its category | CAT-01 |
| PROD-02 | Twenty products in a category, first page | 200; 12 items starting at Item 01; `page 1, pageSize 12, total 20, totalPages 2` | |
| PROD-03 | Twenty products in a category, `page=2` | 200; 8 items starting at Item 13 | |
| PROD-04 | Search in upper case for a name stored in mixed case | 200; only the matching product | CAT-02 |
| PROD-05 | Filter by a category; one product is in two categories | 200; exactly the category's two products | |
| PROD-06 | `minPrice=1000&maxPrice=3000` over 500, 1500 and 5000 | 200; only the 1500 product (among the test's own) | |
| PROD-07 | `sort=price_desc` | 200; prices 1899, 1499, 1250 | |
| PROD-08 | `page=0` | 400 `VALIDATION_FAILED`; `fieldErrors.page` = "Page must be at least 1" | |
