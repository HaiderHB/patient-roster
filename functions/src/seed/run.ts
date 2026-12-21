import { firestore } from "../firebase";
import { createFirestorePatientRepository } from "../repositories/firestorePatientRepository";
import { seedIfEmpty } from "./seed";

/**
 * `npm run seed`: loads the fictional demo patients into Firestore.
 *
 * Targets the emulator when FIRESTORE_EMULATOR_HOST is set. Otherwise it uses
 * Application Default Credentials and the project in GOOGLE_CLOUD_PROJECT.
 * It never adds to a database that already has patients.
 */
const target = process.env.FIRESTORE_EMULATOR_HOST
  ? "the Firestore emulator"
  : `project ${process.env.GOOGLE_CLOUD_PROJECT ?? "(from default credentials)"}`;

const added = await seedIfEmpty(createFirestorePatientRepository(firestore()));
console.log(added > 0 ? `Added ${added} fictional patients to ${target}.` : `Nothing added: ${target} already has patients.`);
