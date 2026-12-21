import { describe, expect, it } from "vitest";
import { ageInMonths, daysSince, formatAge, formatUsDate, isValidIsoDate, parseUsDate } from "./dates";

describe("isValidIsoDate", () => {
  it("accepts real dates and rejects impossible ones", () => {
    expect(isValidIsoDate("2020-02-29")).toBe(true);
    expect(isValidIsoDate("2019-02-29")).toBe(false);
    expect(isValidIsoDate("2019-04-31")).toBe(false);
    expect(isValidIsoDate("2019-4-9")).toBe(false);
  });
});

describe("parseUsDate", () => {
  it.each([
    ["4/9/2019", "2019-04-09"],
    ["04/09/2019", "2019-04-09"],
    ["04-09-2019", "2019-04-09"],
    ["04092019", "2019-04-09"],
    [" 12/31/2015 ", "2015-12-31"],
  ])("reads %s", (typed, iso) => {
    expect(parseUsDate(typed)).toBe(iso);
  });

  it.each(["4/9/19", "02/30/2019", "2019-04-09", "April 9", ""])("refuses %s", (typed) => {
    expect(parseUsDate(typed)).toBeNull();
  });

  it("round-trips with formatUsDate", () => {
    expect(formatUsDate(parseUsDate("4/9/2019")!)).toBe("04/09/2019");
  });
});

describe("age", () => {
  it("counts completed months, so the birthday itself counts", () => {
    expect(ageInMonths("2019-04-09", "2026-04-08")).toBe(83);
    expect(ageInMonths("2019-04-09", "2026-04-09")).toBe(84);
  });

  it("shows months under two years old and years after", () => {
    expect(formatAge("2025-06-15", "2026-12-21")).toBe("18 mo");
    expect(formatAge("2019-04-09", "2026-12-21")).toBe("7 yrs");
  });

  it("handles a leap-day birthday in a non-leap year", () => {
    expect(formatAge("2020-02-29", "2025-02-28")).toBe("4 yrs");
    expect(formatAge("2020-02-29", "2025-03-01")).toBe("5 yrs");
  });
});

describe("daysSince", () => {
  it("counts whole days and never goes negative", () => {
    const now = new Date("2026-12-21T12:00:00Z");
    expect(daysSince("2026-12-09T08:00:00Z", now)).toBe(12);
    expect(daysSince("2026-12-21T11:00:00Z", now)).toBe(0);
    expect(daysSince("2026-12-25T00:00:00Z", now)).toBe(0);
  });
});
