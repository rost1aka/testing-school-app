# /reports/uap

Source of truth: `apps/api/test/api/domain/reports/uap-reports.api.spec.ts`

Every endpoint is checked for the owner, another agent, no session and an unknown id where it applies.

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| REP-01 | File a valid CE-1 report | 201; the stored report, `amendedAt` null, empty optional fields null | UAP-01, UAP-22 |
| REP-02 | File with a whitespace-only narrative | 400 `VALIDATION_FAILED`; `fieldErrors.narrative` = "Narrative is required." | UAP-04, UAP-06 |
| REP-03 | File without a session | 401 | UAP-01 |
| REP-04 | File with a case number already on file | 409 `CASE_NUMBER_TAKEN`, reported against `caseNumber` | UAP-07 |
| REP-05 | Two agents have a report each; one lists | 200; only their own report | UAP-02 |
| REP-06 | The owner reads their report | 200; the report as filed | UAP-02 |
| REP-07 | Another agent reads it | 403 | UAP-02 |
| REP-08 | Read an unknown id | 404 | |
| REP-09 | The owner amends the threat assessment | 200; stored, `amendedAt` set | UAP-03 |
| REP-10 | Another agent amends it | 403; the report is unchanged | UAP-03 |
| REP-11 | Amend an unknown id | 404 | UAP-03 |
| REP-12 | The owner deletes their report | 204; the report is gone | UAP-03 |
| REP-13 | Another agent deletes it | 403; the report stays | UAP-03 |
| REP-14 | Delete an unknown id | 404 | UAP-03 |
