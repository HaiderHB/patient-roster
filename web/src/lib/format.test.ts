import { describe, expect, it } from "vitest";
import type { PatientInput } from "@shared";
import { addressLines, changedFields, matchesSearch, rosterName } from "./format";

const zoe = { firstName: "Zoë", middleName: null, lastName: "O'Connell" };
const mateo = { firstName: "Mateo", middleName: "Alejandro", lastName: "Ramírez-Soto" };

describe("rosterName", () => {
  it("puts the last name first and shortens the middle name", () => {
    expect(rosterName(mateo)).toBe("Ramírez-Soto, Mateo A.");
    expect(rosterName(zoe)).toBe("O'Connell, Zoë");
  });
});

describe("matchesSearch", () => {
  it("ignores case and accents", () => {
    expect(matchesSearch(zoe, "zoe")).toBe(true);
    expect(matchesSearch(mateo, "RAMIREZ")).toBe(true);
  });

  it("matches words in any order, including 'last, first'", () => {
    expect(matchesSearch(mateo, "soto mat")).toBe(true);
    expect(matchesSearch(mateo, "Ramírez-Soto, Mateo")).toBe(true);
    expect(matchesSearch(mateo, "mateo park")).toBe(false);
  });

  it("matches everyone when the search is empty", () => {
    expect(matchesSearch(zoe, "  ")).toBe(true);
  });
});

describe("addressLines", () => {
  it("skips the parts that are missing", () => {
    expect(addressLines({ line1: "6 Garden Terrace", line2: null, city: "Bayonne", state: "NJ", zip: null })).toEqual([
      "6 Garden Terrace",
      "Bayonne, NJ",
    ]);
    expect(addressLines({ line1: null, line2: null, city: null, state: null, zip: null })).toEqual([]);
  });
});

describe("changedFields", () => {
  const before: PatientInput = {
    ...mateo,
    dateOfBirth: "2020-02-29",
    status: "onboarding",
    address: { line1: "77 Palisade Ave", line2: "Unit 2B", city: "Jersey City", state: "NJ", zip: "07306" },
  };

  it("is empty when nothing changed", () => {
    expect(changedFields(before, { ...before, address: { ...before.address } })).toEqual({});
  });

  it("contains only what changed, down to one part of the address", () => {
    const after: PatientInput = { ...before, status: "active", address: { ...before.address, line2: null } };
    expect(changedFields(before, after)).toEqual({ status: "active", address: { line2: null } });
  });
});
