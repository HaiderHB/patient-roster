import type { Address, Patient, PatientInput } from "@shared";
import type { PatientPatch } from "../api/patients";

type Named = Pick<Patient, "firstName" | "middleName" | "lastName">;

/** "Park, Leo J." Last name first, the way a paper roster reads. */
export function rosterName({ firstName, middleName, lastName }: Named): string {
  const initial = middleName ? ` ${middleName.charAt(0).toUpperCase()}.` : "";
  return `${lastName}, ${firstName}${initial}`;
}

export function fullName({ firstName, middleName, lastName }: Named): string {
  return [firstName, middleName, lastName].filter(Boolean).join(" ");
}

export function cityAndState(address: Address): string | null {
  if (address.city && address.state) return `${address.city}, ${address.state}`;
  return address.city ?? address.state ?? null;
}

/** The address as it would be written on an envelope, skipping empty parts. */
export function addressLines(address: Address): string[] {
  const street = [address.line1, address.line2].filter(Boolean).join(", ");
  const cityLine = [cityAndState(address), address.zip].filter(Boolean).join(" ");
  return [street, cityLine].filter((line) => line.length > 0);
}

export function daysLabel(days: number): string {
  if (days === 0) return "Today";
  return days === 1 ? "1 day" : `${days} days`;
}

export function formatDay(isoTimestamp: string): string {
  return new Date(isoTimestamp).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** Lowercase without accents, so typing "zoe" finds "Zoë". */
function searchKey(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** True when every typed word appears somewhere in the patient's name. */
export function matchesSearch(patient: Named, query: string): boolean {
  const words = searchKey(query).split(/[\s,]+/).filter(Boolean);
  const name = searchKey(fullName(patient));
  return words.every((word) => name.includes(word));
}

/**
 * Only the fields that differ. Edits are sent as a partial update so that two
 * people changing different fields of the same patient both keep their change.
 */
export function changedFields(before: PatientInput, after: PatientInput): PatientPatch {
  const patch: PatientPatch = {};
  if (before.firstName !== after.firstName) patch.firstName = after.firstName;
  if (before.middleName !== after.middleName) patch.middleName = after.middleName;
  if (before.lastName !== after.lastName) patch.lastName = after.lastName;
  if (before.dateOfBirth !== after.dateOfBirth) patch.dateOfBirth = after.dateOfBirth;
  if (before.status !== after.status) patch.status = after.status;

  const address: Record<string, string | null> = {};
  for (const part of Object.keys(after.address) as (keyof Address)[]) {
    if (before.address[part] !== after.address[part]) address[part] = after.address[part];
  }
  if (Object.keys(address).length > 0) patch.address = address as Partial<Address>;
  return patch;
}
