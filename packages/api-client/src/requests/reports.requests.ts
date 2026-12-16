import type { UapReportDraft, UapReportValues } from "@school/shared";
import type { ApiClient } from "#client/api-client";

export interface UapReportDto extends UapReportValues {
  id: string;
  createdAt: string;
  amendedAt: string | null;
}

export interface UapReportSummaryDto {
  id: string;
  caseNumber: string;
  sightingDate: string;
  objectShape: string;
  threatAssessment: string;
}

// The API validates what the form posts: the draft (every control a string,
// an array or a boolean), and answers with the stored values.

export const fileReport = (api: ApiClient, input: UapReportDraft) =>
  api.post<UapReportDto>("/reports/uap", input);

export const listReports = (api: ApiClient) => api.get<UapReportSummaryDto[]>("/reports/uap");

export const getReport = (api: ApiClient, id: string) => api.get<UapReportDto>(`/reports/uap/${id}`);

export const amendReport = (api: ApiClient, id: string, input: UapReportDraft) =>
  api.patch<UapReportDto>(`/reports/uap/${id}`, input);

export const deleteReport = (api: ApiClient, id: string) => api.delete(`/reports/uap/${id}`);
