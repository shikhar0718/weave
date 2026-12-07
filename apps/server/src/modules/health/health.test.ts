import { API_PREFIX, ErrorCode } from "@weave/shared";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import * as database from "../../common/database/index.js";

const app = createApp({ logLevel: "silent" });

describe("GET /api/v1/health", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns a healthy response", async () => {
    const response = await request(app).get(`${API_PREFIX}/health`).expect(200);

    expect(response.body).toMatchObject({ ok: true, service: "weave-server" });
    expect(new Date(response.body.timestamp).toString()).not.toBe("Invalid Date");
  });

  it("returns readiness 200 when database is up", async () => {
    vi.spyOn(database, "checkDatabaseHealth").mockResolvedValueOnce(true);

    const response = await request(app).get(`${API_PREFIX}/health/ready`).expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      service: "weave-server",
      database: "up",
    });
    expect(new Date(response.body.timestamp).toString()).not.toBe("Invalid Date");
  });

  it("returns readiness 503 when database is down", async () => {
    vi.spyOn(database, "checkDatabaseHealth").mockResolvedValueOnce(false);

    const response = await request(app).get(`${API_PREFIX}/health/ready`).expect(503);

    expect(response.body).toMatchObject({
      ok: false,
      service: "weave-server",
      database: "down",
    });
  });

  it("returns a structured 404 for unknown routes", async () => {
    const response = await request(app).get("/unknown").expect(404);

    expect(response.body.error.code).toBe(ErrorCode.NOT_FOUND);
    expect(response.body.error.requestId).toBeTypeOf("string");
  });

  it("rejects malformed JSON with VALIDATION_ERROR", async () => {
    const response = await request(app)
      .post(`${API_PREFIX}/health`)
      .set("Content-Type", "application/json")
      .send("{broken")
      .expect(400);

    expect(response.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(response.body.error.message).toBe("Malformed JSON body");
  });
});
