import { z } from "zod";
import { isValidIsoDate, todayIso } from "./dates";
import { US_STATE_CODES } from "./usStates";

/**
 * The patient rules, shared by the form and the API so they cannot drift apart.
 * The browser uses them for instant feedback; the server is the authority.
 */

export const STATUSES = ["inquiry", "onboarding", "active", "churned"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  inquiry: "Inquiry",
  onboarding: "Onboarding",
  active: "Active",
  churned: "Churned",
};

/**
 * Forms send "" for an empty box and API clients may leave a field out.
 * Both are stored as null, never as an empty string.
 */
const blankToNull = (value: unknown) =>
  value === undefined || (typeof value === "string" && value.trim() === "") ? null : value;

const requiredName = (label: string) =>
  z
    .string({ message: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(80, `${label} must be 80 characters or fewer`);

const optionalText = (label: string, max: number) =>
  z.preprocess(
    blankToNull,
    z.string().trim().max(max, `${label} must be ${max} characters or fewer`).nullable(),
  );

const dateOfBirth = z.preprocess(
  blankToNull,
  z
    .string()
    .refine(isValidIsoDate, "Enter a real date, like 04/09/2019")
    .refine((date) => date >= "1900-01-01", "Check the year")
    // todayIso() is the local date in the browser and the UTC date on the server.
    // UTC is never behind a US time zone, so the server cannot reject a date the
    // browser accepted.
    .refine((date) => date <= todayIso(), "Date of birth can't be in the future")
    .nullable(),
);

export const addressSchema = z.object({
  line1: optionalText("Street address", 120),
  line2: optionalText("Apartment or unit", 120),
  city: optionalText("City", 80),
  state: z.preprocess(blankToNull, z.enum(US_STATE_CODES, { message: "Choose a state" }).nullable()),
  // Text, not a number: ZIP codes in New Jersey and New England start with 0.
  zip: z.preprocess(
    blankToNull,
    z
      .string()
      .trim()
      .regex(/^\d{5}(-\d{4})?$/, "Use a 5-digit ZIP or ZIP+4")
      .nullable(),
  ),
});

const patientFields = z.object({
  firstName: requiredName("First name"),
  middleName: optionalText("Middle name", 80),
  lastName: requiredName("Last name"),
  dateOfBirth,
  status: z.enum(STATUSES, { message: "Choose a status" }),
  // A patient with no address yet is the same as one with every part blank.
  address: z.preprocess((value) => value ?? {}, addressSchema),
});

/**
 * What a provider enters. Only a name is needed to record an inquiry, but a
 * patient cannot be Active until the record is complete.
 */
export const patientInputSchema = patientFields.superRefine((patient, ctx) => {
  if (patient.status !== "active") return;
  for (const field of missingForActive(patient)) {
    ctx.addIssue({
      code: "custom",
      path: field.path.split("."),
      message: `Add the ${field.label} before marking this patient Active`,
    });
  }
});

export type PatientInput = z.infer<typeof patientInputSchema>;
export type Address = PatientInput["address"];

/** A stored patient: what was entered, plus what the system tracks. */
export interface Patient extends PatientInput {
  id: string;
  /** When the current status began (ISO timestamp). */
  statusSince: string;
  createdAt: string;
  updatedAt: string;
}

export interface StatusChange {
  /** null for the first entry, when the patient was added. */
  from: Status | null;
  to: Status;
  at: string;
}

export const PATIENT_INPUT_KEYS = [
  "firstName",
  "middleName",
  "lastName",
  "dateOfBirth",
  "status",
  "address",
] as const satisfies readonly (keyof PatientInput)[];

/** The entered fields of a stored patient, without the ones the system tracks. */
export function toPatientInput(patient: Patient): PatientInput {
  const { firstName, middleName, lastName, dateOfBirth, status, address } = patient;
  return { firstName, middleName, lastName, dateOfBirth, status, address: { ...address } };
}

type Completeness = Pick<PatientInput, "dateOfBirth" | "address">;

/** The fields still needed before this patient can be Active. */
export function missingForActive(patient: Completeness): { path: string; label: string }[] {
  const missing: { path: string; label: string }[] = [];
  if (!patient.dateOfBirth) missing.push({ path: "dateOfBirth", label: "date of birth" });
  if (!patient.address.line1) missing.push({ path: "address.line1", label: "street address" });
  if (!patient.address.city) missing.push({ path: "address.city", label: "city" });
  if (!patient.address.state) missing.push({ path: "address.state", label: "state" });
  if (!patient.address.zip) missing.push({ path: "address.zip", label: "ZIP code" });
  return missing;
}

/** A short phrase for the roster, e.g. "date of birth and address". Null when complete. */
export function describeMissing(patient: Completeness): string | null {
  const paths = missingForActive(patient).map((field) => field.path);
  const parts: string[] = [];
  if (paths.includes("dateOfBirth")) parts.push("date of birth");
  if (paths.some((path) => path.startsWith("address."))) parts.push("address");
  return parts.length > 0 ? parts.join(" and ") : null;
}

export type ValidationResult =
  | { ok: true; value: PatientInput }
  | { ok: false; fields: Record<string, string> };

/**
 * Checks a candidate patient. On failure, `fields` maps a field path such as
 * "address.zip" to one message, which is the shape the form and the API share.
 */
export function validatePatientInput(candidate: unknown): ValidationResult {
  const result = patientInputSchema.safeParse(candidate);
  if (result.success) return { ok: true, value: result.data };

  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path.join(".");
    fields[path] ??= issue.message; // keep the first message for each field
  }
  return { ok: false, fields };
}
