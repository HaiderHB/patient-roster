import type { Patient, PatientInput, StatusChange } from "@shared";

/**
 * Storage for patients. The service decides what is valid; a repository only
 * stores and retrieves. Two implementations exist: Firestore, and an in-memory
 * one used by tests and `npm run dev:memory`.
 *
 * `now` is passed in rather than read from the clock, so tests and the seed
 * script can place events in the past.
 */
export interface PatientRepository {
  list(): Promise<Patient[]>;
  get(id: string): Promise<Patient | null>;
  create(input: PatientInput, now: string): Promise<Patient>;

  /**
   * Reads the patient, applies `change`, and writes the result as one atomic
   * step. If the status changed, the history entry is written in the same step.
   * Resolves to null if the patient does not exist. If `change` throws, nothing
   * is written.
   */
  update(id: string, change: (current: Patient) => PatientInput, now: string): Promise<Patient | null>;

  /** Oldest first. */
  statusHistory(id: string): Promise<StatusChange[]>;
}
