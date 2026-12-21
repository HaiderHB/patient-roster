import {
  PATIENT_INPUT_KEYS,
  toPatientInput,
  validatePatientInput,
  type Patient,
  type PatientInput,
  type StatusChange,
} from "@shared";
import { notFound, validationFailed } from "../errors";
import type { PatientRepository } from "../repositories/patientRepository";

export type PatientService = ReturnType<typeof createPatientService>;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Firestore auto-ids and UUIDs. Anything else cannot be a patient id.
const isPatientId = (id: string) => /^[A-Za-z0-9_-]{1,64}$/.test(id);

/** Validates with the shared rules and turns a failure into a 400 the form can read. */
function parseInput(candidate: unknown): PatientInput {
  const result = validatePatientInput(candidate);
  if (!result.ok) throw validationFailed(result.fields);
  return result.value;
}

const byName = (a: Patient, b: Patient) =>
  a.lastName.localeCompare(b.lastName, "en", { sensitivity: "base" }) ||
  a.firstName.localeCompare(b.firstName, "en", { sensitivity: "base" });

/**
 * The patient rules that are not about HTTP and not about storage.
 * `clock` is injectable so tests can control time.
 */
export function createPatientService(
  repo: PatientRepository,
  clock: () => string = () => new Date().toISOString(),
) {
  return {
    /**
     * Every patient, sorted by name. One practice has a few hundred patients at
     * most, so the roster is sent whole and filtered in the browser. The README
     * covers what would change at a larger scale.
     */
    async list(): Promise<Patient[]> {
      const patients = await repo.list();
      return patients.sort(byName);
    },

    async get(id: string): Promise<{ patient: Patient; statusHistory: StatusChange[] }> {
      const patient = isPatientId(id) ? await repo.get(id) : null;
      if (!patient) throw notFound();
      return { patient, statusHistory: await repo.statusHistory(id) };
    },

    async create(body: unknown): Promise<Patient> {
      return repo.create(parseInput(body), clock());
    },

    /**
     * A partial update: only the fields sent are changed. The change is merged
     * onto the stored record and the whole result is validated, so a patient
     * cannot become Active through a partial update that skips the checks.
     */
    async update(id: string, body: unknown): Promise<Patient> {
      if (!isPatientId(id)) throw notFound();
      if (!isObject(body)) throw validationFailed({ body: "Send a JSON object" });

      const updated = await repo.update(
        id,
        (current) => {
          const candidate: Record<string, unknown> = toPatientInput(current);
          for (const key of PATIENT_INPUT_KEYS) {
            if (key in body) candidate[key] = body[key];
          }
          // The address merges one level down, so sending only { zip } keeps the street.
          if (isObject(body.address)) {
            candidate.address = { ...current.address, ...body.address };
          }
          return parseInput(candidate);
        },
        clock(),
      );
      if (!updated) throw notFound();
      return updated;
    },
  };
}
