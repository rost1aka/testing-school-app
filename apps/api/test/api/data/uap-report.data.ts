import { randomInt } from "node:crypto";
import { emptyUapReportDraft, UapReportDraft } from "@school/shared";

// Case numbers are unique across the Bureau. Starting each file at a random
// point keeps the reports one test files apart without coordination.
let lastCaseNumber = randomInt(0, 9000);

export function uniqueCaseNumber(): string {
  lastCaseNumber = (lastCaseNumber + 1) % 10000;
  return `UAP-2026-${String(lastCaseNumber).padStart(4, "0")}`;
}

/** What the form posts for a valid CE-1 sighting with every conditional field left empty. */
export function reportDraft(overrides: Partial<UapReportDraft> = {}): UapReportDraft {
  return {
    ...emptyUapReportDraft,
    caseNumber: uniqueCaseNumber(),
    reportingAgentName: "Avery Agent",
    badgeNumber: "JTT047101111",
    fieldOffice: "ROSWELL",
    sightingDate: "2026-07-14",
    reportFiledDate: "2026-07-15",
    sightingLocation: "Route 285, eleven miles north of Roswell",
    objectShape: "DISC",
    objectCount: "ONE",
    observationDuration: "ONE_TO_5_MIN",
    narrative: "A metallic disc held station over the highway, then left northward.",
    encounterClass: "CE1",
    threatAssessment: "NONE",
    classificationLevel: "UNCLASSIFIED",
    certified: true,
    ...overrides,
  };
}
