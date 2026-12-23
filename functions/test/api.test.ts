import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { createMemoryPatientRepository } from "../src/repositories/memoryPatientRepository";

// The API with an in-memory store and a clock the tests control.
let now: string;
let api: ReturnType<typeof request>;

beforeEach(() => {
  now = "2026-12-01T10:00:00.000Z";
  api = request(createApp({ repo: createMemoryPatientRepository(), clock: () => now }));
});

const leo = {
  firstName: "Leo",
  middleName: "James",
  lastName: "Park",
  dateOfBirth: "2019-04-09",
  status: "onboarding",
  address: { line1: "22 Birch Lane", line2: "Apt 3", city: "Hoboken", state: "NJ", zip: "07030" },
};

async function create(patient: object = leo) {
  const response = await api.post("/api/patients").send(patient).expect(201);
  return response.body;
}

describe("POST /api/patients", () => {
  it("creates a patient and says where to find it", async () => {
    const response = await api.post("/api/patients").send(leo).expect(201);

    expect(response.body).toMatchObject({ ...leo, statusSince: now, createdAt: now, updatedAt: now });
    expect(response.headers.location).toBe(`/api/patients/${response.body.id}`);
  });

  it("accepts an inquiry with only a name", async () => {
    const patient = await create({ firstName: "Ruby", lastName: "Castellano", status: "inquiry" });

    expect(patient).toMatchObject({ middleName: null, dateOfBirth: null, address: { line1: null, zip: null } });
  });

  it("answers 400 with a message for each field that is wrong", async () => {
    const response = await api
      .post("/api/patients")
      .send({ ...leo, firstName: " ", dateOfBirth: "2019-02-30", address: { ...leo.address, zip: "7030" } })
      .expect(400);

    expect(response.body.error.code).toBe("validation_failed");
    expect(Object.keys(response.body.error.fields).sort()).toEqual(["address.zip", "dateOfBirth", "firstName"]);
  });

  it("refuses an Active patient with an incomplete record", async () => {
    const response = await api
      .post("/api/patients")
      .send({ firstName: "Ruby", lastName: "Castellano", status: "active" })
      .expect(400);

    expect(response.body.error.fields.dateOfBirth).toBe("Required to mark this patient Active");
  });

  it("ignores fields a client must not set", async () => {
    const patient = await create({ ...leo, id: "chosen-by-client", createdAt: "2000-01-01T00:00:00.000Z" });

    expect(patient.id).not.toBe("chosen-by-client");
    expect(patient.createdAt).toBe(now);
  });

  it("answers 400 to a body that is not JSON", async () => {
    const response = await api
      .post("/api/patients")
      .set("Content-Type", "application/json")
      .send("{ not json")
      .expect(400);

    expect(response.body.error.code).toBe("bad_request");
  });

  it("answers 413 to a body far larger than a patient", async () => {
    const response = await api
      .post("/api/patients")
      .send({ ...leo, notes: "x".repeat(30_000) })
      .expect(413);

    expect(response.body.error.code).toBe("too_large");
  });

  it("keeps that limit when the platform has already parsed the body, as Cloud Functions does", async () => {
    const platform = express();
    platform.use(
      express.json({
        limit: "10mb",
        verify: (req, _res, buffer) => {
          (req as { rawBody?: Buffer }).rawBody = buffer;
        },
      }),
    );
    platform.use(createApp({ repo: createMemoryPatientRepository() }));

    const response = await request(platform)
      .post("/api/patients")
      .send({ ...leo, notes: "x".repeat(30_000) })
      .expect(413);

    expect(response.body.error.code).toBe("too_large");
  });
});

describe("GET /api/patients", () => {
  it("lists patients by last name, then first name", async () => {
    await create({ firstName: "Noah", lastName: "Bennett", status: "inquiry" });
    await create({ firstName: "Amara", lastName: "Eze", status: "inquiry" });
    await create({ firstName: "Ava", lastName: "bennett", status: "inquiry" });

    const response = await api.get("/api/patients").expect(200);

    expect(response.body.patients.map((p: { firstName: string }) => p.firstName)).toEqual(["Ava", "Noah", "Amara"]);
  });

  it("is never cacheable", async () => {
    const response = await api.get("/api/patients").expect(200);

    expect(response.headers["cache-control"]).toBe("no-store");
  });
});

describe("GET /api/patients/:id", () => {
  it("returns the patient with its status history", async () => {
    const { id } = await create();

    const response = await api.get(`/api/patients/${id}`).expect(200);

    expect(response.body.patient).toMatchObject(leo);
    expect(response.body.statusHistory).toEqual([{ from: null, to: "onboarding", at: now }]);
  });

  it("answers 404 for an unknown id", async () => {
    const response = await api.get("/api/patients/nobody").expect(404);

    expect(response.body.error.code).toBe("not_found");
  });
});

describe("PATCH /api/patients/:id", () => {
  it("changes only the fields that were sent", async () => {
    const { id } = await create();

    const response = await api.patch(`/api/patients/${id}`).send({ address: { zip: "07031" } }).expect(200);

    expect(response.body).toMatchObject({ ...leo, address: { ...leo.address, zip: "07031" } });
  });

  it("records a status change and restarts the days-in-status clock", async () => {
    const { id } = await create();
    const created = now;
    now = "2026-12-15T09:30:00.000Z";

    const updated = await api.patch(`/api/patients/${id}`).send({ status: "active" }).expect(200);
    const { body } = await api.get(`/api/patients/${id}`).expect(200);

    expect(updated.body).toMatchObject({ status: "active", statusSince: now, createdAt: created });
    expect(body.statusHistory).toEqual([
      { from: null, to: "onboarding", at: created },
      { from: "onboarding", to: "active", at: now },
    ]);
  });

  it("leaves the days-in-status clock alone when the status does not change", async () => {
    const { id } = await create();
    const created = now;
    now = "2026-12-15T09:30:00.000Z";

    const response = await api.patch(`/api/patients/${id}`).send({ middleName: "" }).expect(200);

    expect(response.body).toMatchObject({ middleName: null, statusSince: created, updatedAt: now });
  });

  it("will not make a patient Active while details are missing, and changes nothing", async () => {
    const { id } = await create({ firstName: "Ruby", lastName: "Castellano", status: "inquiry" });

    const response = await api.patch(`/api/patients/${id}`).send({ status: "active" }).expect(400);
    const { body } = await api.get(`/api/patients/${id}`).expect(200);

    expect(Object.keys(response.body.error.fields)).toContain("address.zip");
    expect(body.patient.status).toBe("inquiry");
    expect(body.statusHistory).toHaveLength(1);
  });

  it("answers 404 for an unknown id", async () => {
    await api.patch("/api/patients/nobody").send({ status: "churned" }).expect(404);
  });
});
