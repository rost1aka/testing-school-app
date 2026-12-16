import { describe, expect, test } from "vitest";
import type { UapReportDto, UapReportSummaryDto } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { reportDraft } from "@test/api/data/uap-report.data";
import { issueToken } from "@test/api/state/auth.state";
import { registerCleanup } from "@test/api/state/cleanup";
import { fileReport, findReport, removeReportIfPresent } from "@test/api/state/reports.state";
import { createUser, TestUser } from "@test/api/state/users.state";

// Source of truth for docs/test-cases/reports/uap-reports.md
// Every route is an agent reading or writing their own reports (UAP-01..03):
// each endpoint gets the owner, another agent, no session and an unknown id.
const UNKNOWN_ID = "uap_does_not_exist";

async function signedIn(user: TestUser) {
  const api = createApi();
  api.setToken(await issueToken(user));
  return api;
}

describe("POST /reports/uap", () => {
  describe("happy path", () => {
    test("REP-01: files a report for the signed-in agent", async () => {
      const agent = await createUser();
      const draft = reportDraft();
      const api = await signedIn(agent);

      const res = await api.request<UapReportDto>({ method: "POST", url: "/reports/uap", body: draft });
      const id = res.body?.id;
      if (id) registerCleanup("filed report", () => removeReportIfPresent(agent.id, id));

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ caseNumber: draft.caseNumber, amendedAt: null, estimatedAltitude: null });
      expect(await findReport(agent, res.body.id)).toMatchObject({ caseNumber: draft.caseNumber });
    });
  });

  describe("validation", () => {
    test("REP-02: a missing narrative returns 400 against the narrative field", async () => {
      const agent = await createUser();
      const api = await signedIn(agent);

      const res = await api.request<{ id?: string; code: string; fieldErrors: Record<string, string[]> }>({
        method: "POST",
        url: "/reports/uap",
        body: reportDraft({ narrative: "   " }),
      });
      const id = res.body?.id;
      if (id) registerCleanup("filed report", () => removeReportIfPresent(agent.id, id));

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("VALIDATION_FAILED");
      expect(res.body.fieldErrors.narrative).toEqual(["Narrative is required."]);
    });
  });

  describe("authentication", () => {
    test("REP-03: no session returns 401", async () => {
      const res = await createApi().request({ method: "POST", url: "/reports/uap", body: reportDraft() });

      expect(res.status).toBe(401);
    });
  });

  describe("conflicts", () => {
    test("REP-04: a case number already on file returns 409 against the case number", async () => {
      const agent = await createUser();
      const existing = await fileReport(agent);
      const api = await signedIn(agent);

      const res = await api.request<{ id?: string; code: string; fieldErrors: Record<string, string[]> }>({
        method: "POST",
        url: "/reports/uap",
        body: reportDraft({ caseNumber: existing.caseNumber }),
      });
      const id = res.body?.id;
      if (id) registerCleanup("filed report", () => removeReportIfPresent(agent.id, id));

      expect(res.status).toBe(409);
      expect(res.body.code).toBe("CASE_NUMBER_TAKEN");
      expect(res.body.fieldErrors.caseNumber).toEqual(["That case number is already on file."]);
    });
  });
});

describe("GET /reports/uap", () => {
  test("REP-05: lists only the signed-in agent's reports", async () => {
    const agent = await createUser();
    const other = await createUser();
    const mine = await fileReport(agent);
    await fileReport(other);
    const api = await signedIn(agent);

    const res = await api.request<UapReportSummaryDto[]>({ method: "GET", url: "/reports/uap" });

    expect(res.status).toBe(200);
    expect(res.body.map((report) => report.id)).toEqual([mine.id]);
  });
});

describe("GET /reports/uap/:id", () => {
  test("REP-06: the owner reads their report", async () => {
    const agent = await createUser();
    const report = await fileReport(agent);
    const api = await signedIn(agent);

    const res = await api.request<UapReportDto>({ method: "GET", url: `/reports/uap/${report.id}` });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(report);
  });

  test("REP-07: another agent gets 403", async () => {
    const report = await fileReport(await createUser());
    const api = await signedIn(await createUser());

    const res = await api.request({ method: "GET", url: `/reports/uap/${report.id}` });

    expect(res.status).toBe(403);
  });

  test("REP-08: an unknown id returns 404", async () => {
    const api = await signedIn(await createUser());

    const res = await api.request({ method: "GET", url: `/reports/uap/${UNKNOWN_ID}` });

    expect(res.status).toBe(404);
  });
});

describe("PATCH /reports/uap/:id", () => {
  test("REP-09: the owner amends their report", async () => {
    const agent = await createUser();
    const report = await fileReport(agent);
    const api = await signedIn(agent);

    const res = await api.request<UapReportDto>({
      method: "PATCH",
      url: `/reports/uap/${report.id}`,
      body: reportDraft({ caseNumber: report.caseNumber, threatAssessment: "LOW" }),
    });

    expect(res.status).toBe(200);
    expect(await findReport(agent, report.id)).toMatchObject({ threatAssessment: "LOW", amendedAt: expect.any(String) });
  });

  test("REP-10: another agent gets 403 and the report is unchanged", async () => {
    const agent = await createUser();
    const report = await fileReport(agent);
    const api = await signedIn(await createUser());

    const res = await api.request({
      method: "PATCH",
      url: `/reports/uap/${report.id}`,
      body: reportDraft({ caseNumber: report.caseNumber, threatAssessment: "LOW" }),
    });

    expect(res.status).toBe(403);
    expect(await findReport(agent, report.id)).toMatchObject({ threatAssessment: "NONE", amendedAt: null });
  });

  test("REP-11: an unknown id returns 404", async () => {
    const api = await signedIn(await createUser());

    const res = await api.request({ method: "PATCH", url: `/reports/uap/${UNKNOWN_ID}`, body: reportDraft() });

    expect(res.status).toBe(404);
  });
});

describe("DELETE /reports/uap/:id", () => {
  test("REP-12: the owner deletes their report", async () => {
    const agent = await createUser();
    const report = await fileReport(agent);
    const api = await signedIn(agent);

    const res = await api.request({ method: "DELETE", url: `/reports/uap/${report.id}` });

    expect(res.status).toBe(204);
    expect(await findReport(agent, report.id)).toBeNull();
  });

  test("REP-13: another agent gets 403 and the report stays", async () => {
    const agent = await createUser();
    const report = await fileReport(agent);
    const api = await signedIn(await createUser());

    const res = await api.request({ method: "DELETE", url: `/reports/uap/${report.id}` });

    expect(res.status).toBe(403);
    expect(await findReport(agent, report.id)).not.toBeNull();
  });

  test("REP-14: an unknown id returns 404", async () => {
    const api = await signedIn(await createUser());

    const res = await api.request({ method: "DELETE", url: `/reports/uap/${UNKNOWN_ID}` });

    expect(res.status).toBe(404);
  });
});
