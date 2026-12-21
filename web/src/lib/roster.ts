import { daysSince, describeMissing, type Patient, type Status } from "@shared";

const RECENT_DAYS = 30;

/** The numbers shown in the cards above the roster. */
export interface RosterSummary {
  total: number;
  counts: Record<Status, number>;
  /** Days the longest-waiting family has spent in each incoming stage. Null when the stage is empty. */
  longestWait: { inquiry: number | null; onboarding: number | null };
  /** How many patients entered each status in the last 30 days. */
  recent: { active: number; churned: number };
  /** Incoming patients whose record still lacks a date of birth or an address. */
  needDetails: number;
}

export function summarizeRoster(patients: Patient[], now: Date = new Date()): RosterSummary {
  const summary: RosterSummary = {
    total: patients.length,
    counts: { inquiry: 0, onboarding: 0, active: 0, churned: 0 },
    longestWait: { inquiry: null, onboarding: null },
    recent: { active: 0, churned: 0 },
    needDetails: 0,
  };

  for (const patient of patients) {
    const days = daysSince(patient.statusSince, now);
    summary.counts[patient.status] += 1;

    if (patient.status === "inquiry" || patient.status === "onboarding") {
      summary.longestWait[patient.status] = Math.max(summary.longestWait[patient.status] ?? 0, days);
      if (describeMissing(patient)) summary.needDetails += 1;
    } else if (days <= RECENT_DAYS) {
      summary.recent[patient.status] += 1;
    }
  }
  return summary;
}
