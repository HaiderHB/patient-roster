import { onRequest } from "firebase-functions/v2/https";
import { createApp } from "./app";
import { firestore } from "./firebase";
import { createFirestorePatientRepository } from "./repositories/firestorePatientRepository";

const app = createApp({
  repo: createFirestorePatientRepository(firestore()),
  rateLimitPerMinute: 300,
});

/**
 * The whole API as one HTTPS function. Firebase Hosting forwards /api/** here,
 * so the browser talks to a single origin. The demo has no login, so the
 * instance cap and the rate limit are what bound its cost.
 */
export const api = onRequest({ region: "us-central1", maxInstances: 2, memory: "256MiB" }, app);
