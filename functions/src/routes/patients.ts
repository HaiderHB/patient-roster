import { Router } from "express";
import type { PatientService } from "../services/patientService";

/** HTTP only: read the request, call the service, shape the response. */
export function patientRoutes(service: PatientService): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json({ patients: await service.list() });
  });

  router.post("/", async (req, res) => {
    const patient = await service.create(req.body);
    res.status(201).location(`/api/patients/${patient.id}`).json(patient);
  });

  router.get("/:id", async (req, res) => {
    res.json(await service.get(req.params.id));
  });

  router.patch("/:id", async (req, res) => {
    res.json(await service.update(req.params.id, req.body));
  });

  return router;
}
