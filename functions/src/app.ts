import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import { errorHandler, HttpError, tooLarge } from "./errors";
import type { PatientRepository } from "./repositories/patientRepository";
import { patientRoutes } from "./routes/patients";
import { createPatientService } from "./services/patientService";

/** A patient is a handful of short fields, so a request far larger than that is not one. */
const MAX_BODY_BYTES = 20 * 1024;

export interface AppOptions {
  repo: PatientRepository;
  clock?: () => string;
  /** Requests allowed per client per minute. Left off in tests. */
  rateLimitPerMinute?: number;
}

/**
 * Builds the API. The same app runs as a Cloud Function (index.ts), as a local
 * server (server.ts) and inside the tests, each with its own repository.
 */
export function createApp({ repo, clock, rateLimitPerMinute }: AppOptions): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // the function sits behind Firebase Hosting

  // Patient data must never be kept by a browser or CDN cache.
  app.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  if (rateLimitPerMinute) {
    app.use(
      rateLimit({ windowMs: 60_000, limit: rateLimitPerMinute, standardHeaders: "draft-7", legacyHeaders: false }),
    );
  }

  // On Cloud Functions the platform reads and parses the body before this app
  // runs, so express.json's own limit never applies there. Check the size here too.
  app.use((req, _res, next) => {
    const received = (req as { rawBody?: Buffer }).rawBody?.length ?? Number(req.headers["content-length"] ?? 0);
    next(received > MAX_BODY_BYTES ? tooLarge() : undefined);
  });
  app.use(express.json({ limit: MAX_BODY_BYTES }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/api/patients", patientRoutes(createPatientService(repo, clock)));

  app.use((_req, _res, next) => {
    next(new HttpError(404, "not_found", "No such route"));
  });
  app.use(errorHandler);

  return app;
}
