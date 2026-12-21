import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/**
 * The Firestore client. Credentials and project come from the environment: the
 * function's own service account in production, the emulator when
 * FIRESTORE_EMULATOR_HOST is set.
 */
export function firestore(): Firestore {
  if (getApps().length === 0) initializeApp();
  return getFirestore();
}
