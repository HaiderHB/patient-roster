import { describe, expect, it } from "vitest";
import { describeMissing, validatePatientInput, type PatientInput } from "./patient";

const blankAddress = { line1: "", line2: "", city: "", state: "", zip: "" };

const complete: PatientInput = {
  firstName: "Leo",
  middleName: "James",
  lastName: "Park",
  dateOfBirth: "2019-04-09",
  status: "active",
  address: { line1: "22 Birch Lane", line2: "Apt 3", city: "Columbus", state: "OH", zip: "43215" },
};

function errorsFor(candidate: unknown): Record<string, string> {
  const result = validatePatientInput(candidate);
  return result.ok ? {} : result.fields;
}

describe("names", () => {
  it("trims names and keeps hyphens, apostrophes and accents as typed", () => {
    const result = validatePatientInput({
      ...complete,
      firstName: "  Zoë ",
      lastName: "O'Neil-Ramírez",
    });
    expect(result).toMatchObject({ ok: true, value: { firstName: "Zoë", lastName: "O'Neil-Ramírez" } });
  });

  it("requires a first and last name", () => {
    const errors = errorsFor({ ...complete, firstName: "   ", lastName: "" });
    expect(errors.firstName).toBe("First name is required");
    expect(errors.lastName).toBe("Last name is required");
  });

  it("stores a blank middle name as null", () => {
    const result = validatePatientInput({ ...complete, middleName: "" });
    expect(result).toMatchObject({ ok: true, value: { middleName: null } });
  });
});

describe("an inquiry", () => {
  it("can be saved with only a name", () => {
    const result = validatePatientInput({
      firstName: "Maya",
      middleName: "",
      lastName: "Okonkwo",
      dateOfBirth: "",
      status: "inquiry",
      address: blankAddress,
    });
    expect(result).toMatchObject({
      ok: true,
      value: { dateOfBirth: null, address: { line1: null, city: null, state: null, zip: null } },
    });
  });

  it("still rejects a filled-in field that is wrong", () => {
    const errors = errorsFor({
      ...complete,
      status: "inquiry",
      address: { ...blankAddress, zip: "4321" },
    });
    expect(errors["address.zip"]).toBe("Use a 5-digit ZIP or ZIP+4");
  });
});

describe("an active patient", () => {
  it("passes with a complete record", () => {
    expect(validatePatientInput(complete).ok).toBe(true);
  });

  it("needs a date of birth and a full address", () => {
    const errors = errorsFor({ ...complete, dateOfBirth: "", address: blankAddress });
    expect(Object.keys(errors).sort()).toEqual([
      "address.city",
      "address.line1",
      "address.state",
      "address.zip",
      "dateOfBirth",
    ]);
    expect(errors.dateOfBirth).toBe("Add the date of birth before marking this patient Active");
  });

  it("never requires an apartment or unit", () => {
    const result = validatePatientInput({ ...complete, address: { ...complete.address, line2: "" } });
    expect(result.ok).toBe(true);
  });
});

describe("date of birth", () => {
  it.each(["2019-02-30", "2019-13-01", "04/09/2019", "19-04-09"])("rejects %s", (dateOfBirth) => {
    expect(errorsFor({ ...complete, dateOfBirth }).dateOfBirth).toBeDefined();
  });

  it("accepts a leap day", () => {
    expect(validatePatientInput({ ...complete, dateOfBirth: "2020-02-29" }).ok).toBe(true);
  });

  it("rejects a date in the future", () => {
    expect(errorsFor({ ...complete, dateOfBirth: "2999-01-01" }).dateOfBirth).toBe(
      "Date of birth can't be in the future",
    );
  });
});

describe("address", () => {
  it.each(["07030", "07030-1234"])("accepts ZIP %s, keeping the leading zero", (zip) => {
    const result = validatePatientInput({ ...complete, address: { ...complete.address, zip } });
    expect(result).toMatchObject({ ok: true, value: { address: { zip } } });
  });

  it.each(["7030", "ABCDE", "070301234"])("rejects ZIP %s", (zip) => {
    expect(errorsFor({ ...complete, address: { ...complete.address, zip } })["address.zip"]).toBeDefined();
  });

  it("rejects a state that does not exist", () => {
    const errors = errorsFor({ ...complete, address: { ...complete.address, state: "ZZ" } });
    expect(errors["address.state"]).toBe("Choose a state");
  });
});

describe("describeMissing", () => {
  it("is null for a complete record", () => {
    expect(describeMissing(complete)).toBeNull();
  });

  it("names what is still needed", () => {
    const address = { line1: null, line2: null, city: null, state: null, zip: null };
    expect(describeMissing({ dateOfBirth: null, address })).toBe("date of birth and address");
    expect(describeMissing({ dateOfBirth: "2019-04-09", address })).toBe("address");
    expect(describeMissing({ dateOfBirth: null, address: complete.address })).toBe("date of birth");
  });
});
