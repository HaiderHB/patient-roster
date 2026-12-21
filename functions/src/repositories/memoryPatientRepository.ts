import { randomUUID } from "node:crypto";
import type { Patient, StatusChange } from "@shared";
import type { PatientRepository } from "./patientRepository";

/** Keeps patients in memory. Same behaviour as the Firestore repository, no setup. */
export function createMemoryPatientRepository(): PatientRepository {
  const patients = new Map<string, Patient>();
  const histories = new Map<string, StatusChange[]>();

  // Hand out copies so callers cannot change stored records by accident.
  const copy = (patient: Patient): Patient => ({ ...patient, address: { ...patient.address } });

  return {
    async list() {
      return [...patients.values()].map(copy);
    },

    async get(id) {
      const patient = patients.get(id);
      return patient ? copy(patient) : null;
    },

    async create(input, now) {
      const patient: Patient = { ...input, id: randomUUID(), statusSince: now, createdAt: now, updatedAt: now };
      patients.set(patient.id, copy(patient));
      histories.set(patient.id, [{ from: null, to: input.status, at: now }]);
      return patient;
    },

    async update(id, change, now) {
      const current = patients.get(id);
      if (!current) return null;

      const next = change(copy(current));
      const statusChanged = next.status !== current.status;
      const updated: Patient = {
        ...current,
        ...next,
        updatedAt: now,
        statusSince: statusChanged ? now : current.statusSince,
      };
      patients.set(id, copy(updated));
      if (statusChanged) {
        histories.get(id)!.push({ from: current.status, to: next.status, at: now });
      }
      return updated;
    },

    async statusHistory(id) {
      return [...(histories.get(id) ?? [])];
    },
  };
}
