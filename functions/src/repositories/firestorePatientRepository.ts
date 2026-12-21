import { Timestamp, type DocumentSnapshot, type Firestore } from "firebase-admin/firestore";
import type { Patient, StatusChange } from "@shared";
import type { PatientRepository } from "./patientRepository";

const toTimestamp = (iso: string) => Timestamp.fromDate(new Date(iso));
const toIso = (timestamp: Timestamp) => timestamp.toDate().toISOString();

/** Firestore stores real timestamps; the rest of the app works with ISO strings. */
function toPatient(doc: DocumentSnapshot): Patient {
  const data = doc.data()!;
  return {
    id: doc.id,
    firstName: data.firstName,
    middleName: data.middleName,
    lastName: data.lastName,
    dateOfBirth: data.dateOfBirth, // a YYYY-MM-DD string on purpose, see shared/dates.ts
    status: data.status,
    address: data.address,
    statusSince: toIso(data.statusSince),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

/**
 * Layout:
 *   patients/{id}                     the patient
 *   patients/{id}/statusHistory/{id}  one document per status change
 */
export function createFirestorePatientRepository(db: Firestore): PatientRepository {
  const patients = db.collection("patients");
  const historyOf = (id: string) => patients.doc(id).collection("statusHistory");

  return {
    async list() {
      const snapshot = await patients.get();
      return snapshot.docs.map(toPatient);
    },

    async get(id) {
      const doc = await patients.doc(id).get();
      return doc.exists ? toPatient(doc) : null;
    },

    async create(input, now) {
      const ref = patients.doc();
      const at = toTimestamp(now);

      // The patient and its first history entry are written together or not at all.
      const batch = db.batch();
      batch.create(ref, { ...input, statusSince: at, createdAt: at, updatedAt: at });
      batch.create(historyOf(ref.id).doc(), { from: null, to: input.status, at });
      await batch.commit();

      return { ...input, id: ref.id, statusSince: now, createdAt: now, updatedAt: now };
    },

    async update(id, change, now) {
      // A transaction, so the change is applied to the latest stored version.
      // Two people editing different fields at the same moment both keep their edit.
      return db.runTransaction(async (tx) => {
        const ref = patients.doc(id);
        const doc = await tx.get(ref);
        if (!doc.exists) return null;

        const current = toPatient(doc);
        const next = change(current);
        const at = toTimestamp(now);
        const statusChanged = next.status !== current.status;

        tx.update(ref, { ...next, updatedAt: at, ...(statusChanged && { statusSince: at }) });
        if (statusChanged) {
          tx.create(historyOf(id).doc(), { from: current.status, to: next.status, at });
        }

        return {
          ...current,
          ...next,
          updatedAt: now,
          statusSince: statusChanged ? now : current.statusSince,
        };
      });
    },

    async statusHistory(id) {
      const snapshot = await historyOf(id).orderBy("at", "asc").get();
      return snapshot.docs.map((doc): StatusChange => {
        const data = doc.data();
        return { from: data.from, to: data.to, at: toIso(data.at) };
      });
    },
  };
}
