import { toPatientInput } from "@shared";
import type { PatientRepository } from "../repositories/patientRepository";
import { SEED_PATIENTS, type SeedPatient } from "./seedData";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Loads the demo patients by replaying each one's journey through the normal
 * repository methods with past dates. The seeded status history is therefore
 * written by the same code as real history, not by a separate import path.
 */
export async function seed(
  repo: PatientRepository,
  patients: SeedPatient[] = SEED_PATIENTS,
  now: Date = new Date(),
): Promise<number> {
  const daysAgo = (days: number) => new Date(now.getTime() - days * MS_PER_DAY).toISOString();

  for (const { details, journey } of patients) {
    const [first, ...later] = journey;
    const created = await repo.create({ ...details, status: first[0] }, daysAgo(first[1]));
    for (const [status, days] of later) {
      await repo.update(created.id, (current) => ({ ...toPatientInput(current), status }), daysAgo(days));
    }
  }
  return patients.length;
}

/** Seeds only an empty store, so it is safe to call on every start. */
export async function seedIfEmpty(repo: PatientRepository): Promise<number> {
  const existing = await repo.list();
  return existing.length === 0 ? seed(repo) : 0;
}
