import { beforeEach, describe, expect, it } from "vitest";
import { toPatientInput, type PatientInput } from "@shared";
import { firestore } from "../src/firebase";
import { createFirestorePatientRepository } from "../src/repositories/firestorePatientRepository";
import { createMemoryPatientRepository } from "../src/repositories/memoryPatientRepository";
import type { PatientRepository } from "../src/repositories/patientRepository";

/**
 * One set of expectations for every repository. The in-memory one always runs.
 * The Firestore one runs against the emulator: `npm run test:firestore`.
 */

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;

async function clearEmulator() {
  const project = process.env.GCLOUD_PROJECT ?? "demo-patient-roster";
  await fetch(`http://${emulatorHost}/emulator/v1/projects/${project}/databases/(default)/documents`, {
    method: "DELETE",
  });
}

const implementations: [name: string, enabled: boolean, make: () => Promise<PatientRepository>][] = [
  ["in-memory", true, async () => createMemoryPatientRepository()],
  [
    "Firestore (emulator)",
    Boolean(emulatorHost),
    async () => {
      await clearEmulator();
      return createFirestorePatientRepository(firestore());
    },
  ],
];

const t0 = "2026-11-01T09:00:00.000Z";
const t1 = "2026-11-10T09:00:00.000Z";
const t2 = "2026-12-01T09:00:00.000Z";

const ruby: PatientInput = {
  firstName: "Ruby",
  middleName: null,
  lastName: "Castellano",
  dateOfBirth: null,
  status: "inquiry",
  address: { line1: null, line2: null, city: null, state: null, zip: null },
};

describe.each(implementations)("%s repository", (_name, enabled, make) => {
  let repo: PatientRepository;

  beforeEach(async () => {
    if (enabled) repo = await make();
  });

  it.skipIf(!enabled)("stores a new patient and its first history entry", async () => {
    const created = await repo.create(ruby, t0);

    expect(created).toMatchObject({ ...ruby, statusSince: t0, createdAt: t0, updatedAt: t0 });
    expect(await repo.get(created.id)).toEqual(created);
    expect(await repo.list()).toEqual([created]);
    expect(await repo.statusHistory(created.id)).toEqual([{ from: null, to: "inquiry", at: t0 }]);
  });

  it.skipIf(!enabled)("updates fields without touching the status clock", async () => {
    const { id } = await repo.create(ruby, t0);

    const updated = await repo.update(id, (current) => ({ ...toPatientInput(current), dateOfBirth: "2020-03-21" }), t1);

    expect(updated).toMatchObject({ dateOfBirth: "2020-03-21", statusSince: t0, updatedAt: t1 });
    expect(await repo.get(id)).toEqual(updated);
    expect(await repo.statusHistory(id)).toHaveLength(1);
  });

  it.skipIf(!enabled)("appends to the history, oldest first, when the status changes", async () => {
    const { id } = await repo.create(ruby, t0);
    await repo.update(id, (current) => ({ ...toPatientInput(current), status: "onboarding" }), t1);
    const churned = await repo.update(id, (current) => ({ ...toPatientInput(current), status: "churned" }), t2);

    expect(churned).toMatchObject({ status: "churned", statusSince: t2 });
    expect(await repo.statusHistory(id)).toEqual([
      { from: null, to: "inquiry", at: t0 },
      { from: "inquiry", to: "onboarding", at: t1 },
      { from: "onboarding", to: "churned", at: t2 },
    ]);
  });

  it.skipIf(!enabled)("writes nothing when the change is rejected", async () => {
    const created = await repo.create(ruby, t0);

    const attempt = repo.update(created.id, () => { throw new Error("rejected"); }, t1);

    await expect(attempt).rejects.toThrow("rejected");
    expect(await repo.get(created.id)).toEqual(created);
  });

  it.skipIf(!enabled)("resolves to null for a patient that does not exist", async () => {
    expect(await repo.get("missing")).toBeNull();
    expect(await repo.update("missing", toPatientInput, t1)).toBeNull();
  });
});
