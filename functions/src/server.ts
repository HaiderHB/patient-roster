import { createApp } from "./app";
import { firestore } from "./firebase";
import { createFirestorePatientRepository } from "./repositories/firestorePatientRepository";
import { createMemoryPatientRepository } from "./repositories/memoryPatientRepository";
import { seedIfEmpty } from "./seed/seed";

/** Local development server. Production runs index.ts instead. */

const useMemory = process.env.DATA_STORE === "memory";
const useEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

if (!useMemory && !useEmulator) {
  // Refuse to start rather than point a dev server at a real database.
  console.error("Run `npm run dev` (Firestore emulator) or `npm run dev:memory` from the repo root.");
  process.exit(1);
}

const repo = useMemory ? createMemoryPatientRepository() : createFirestorePatientRepository(firestore());
await seedIfEmpty(repo);

const port = Number(process.env.PORT ?? 8080);
createApp({ repo }).listen(port, () => {
  console.log(`API ready on http://localhost:${port} (${useMemory ? "in-memory store" : "Firestore emulator"})`);
});
