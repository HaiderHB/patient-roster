import { describe, expect, it } from "vitest";
import type { Patient, Status } from "@shared";
import { summarizeRoster } from "./roster";

const now = new Date("2026-12-21T12:00:00Z");
const complete = { line1: "22 Birch Lane", line2: null, city: "Hoboken", state: "NJ" as const, zip: "07030" };
const blank = { line1: null, line2: null, city: null, state: null, zip: null };

function patient(status: Status, daysInStatus: number, isComplete = true): Patient {
  const since = new Date(now.getTime() - daysInStatus * 86_400_000).toISOString();
  return {
    id: `${status}-${daysInStatus}`,
    firstName: "Test",
    middleName: null,
    lastName: "Patient",
    dateOfBirth: isComplete ? "2019-04-09" : null,
    status,
    address: isComplete ? complete : blank,
    statusSince: since,
    createdAt: since,
    updatedAt: since,
  };
}

describe("summarizeRoster", () => {
  it("counts each status and finds the longest wait among incoming families", () => {
    const summary = summarizeRoster(
      [patient("inquiry", 2), patient("inquiry", 27), patient("onboarding", 9), patient("active", 400), patient("churned", 95)],
      now,
    );

    expect(summary.total).toBe(5);
    expect(summary.counts).toEqual({ inquiry: 2, onboarding: 1, active: 1, churned: 1 });
    expect(summary.longestWait).toEqual({ inquiry: 27, onboarding: 9 });
  });

  it("counts who became Active or Churned in the last 30 days", () => {
    const summary = summarizeRoster(
      [patient("active", 9), patient("active", 30), patient("active", 31), patient("churned", 20), patient("churned", 95)],
      now,
    );

    expect(summary.recent).toEqual({ active: 2, churned: 1 });
  });

  it("counts incomplete records only while the family is still coming in", () => {
    const summary = summarizeRoster(
      [patient("inquiry", 1, false), patient("onboarding", 5, false), patient("inquiry", 3), patient("churned", 40, false)],
      now,
    );

    expect(summary.needDetails).toBe(2);
  });

  it("has no longest wait for an empty stage", () => {
    expect(summarizeRoster([], now).longestWait).toEqual({ inquiry: null, onboarding: null });
  });
});
