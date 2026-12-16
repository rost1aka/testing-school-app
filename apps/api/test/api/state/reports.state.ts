import { uapReportSchema, UapReportDraft } from "@school/shared";
import { ReportsService, UapReportView } from "@src/reports/reports.service";
import { UserProfile } from "@src/users/users.service";
import { getService } from "@test/api/setup/app";
import { reportDraft } from "@test/api/data/uap-report.data";
import { registerCleanup } from "@test/api/state/cleanup";

/**
 * Files a report for `agent` through ReportsService.create and registers its
 * removal. The draft goes through the same schema the controller applies, so
 * the service receives exactly what a filing over HTTP would hand it.
 */
export async function fileReport(
  agent: Pick<UserProfile, "id">,
  overrides: Partial<UapReportDraft> = {},
): Promise<UapReportView> {
  const values = uapReportSchema.parse(reportDraft(overrides));
  const report = await getService(ReportsService).create(agent.id, values);
  registerCleanup(`report ${report.id}`, () => removeReportIfPresent(agent.id, report.id));
  return report;
}

/** Native read of the agent's own report; null once it is gone. */
export async function findReport(agent: Pick<UserProfile, "id">, id: string): Promise<UapReportView | null> {
  const reports = getService(ReportsService);
  const listed = (await reports.list(agent.id)).some((report) => report.id === id);
  return listed ? reports.get(agent.id, id) : null;
}

/** Idempotent undo: the action under test may already have deleted the report (ReportsService.remove 404s then). */
export async function removeReportIfPresent(agentId: string, id: string): Promise<void> {
  if (await findReport({ id: agentId }, id)) await getService(ReportsService).remove(agentId, id);
}
