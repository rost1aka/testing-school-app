# Error contract

Source of truth: `apps/api/test/api/domain/platform/error-contract.api.spec.ts`

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| ERR-01 | POST a malformed JSON body | 400 JSON `{ code, message, fieldErrors: null }`; no HTML, no stack trace, no file paths | |
