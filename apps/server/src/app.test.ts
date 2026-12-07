import { API_PREFIX, ErrorCode } from "@weave/shared";
import type { Express } from "express";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("backend foundation", () => {
  let app: Express;

  beforeAll(() => {
    process.env.LOG_LEVEL = "silent";
    app = createApp();
  });

  it("returns the health payload", async () => {
    const response = await request(app).get(`${API_PREFIX}/health`).expect(200);

    expect(response.body).toMatchObject({ ok: true, service: "weave-server" });
    expect(new Date(response.body.timestamp).toString()).not.toBe("Invalid Date");
  });

  it("returns a structured 404", async () => {
    const response = await request(app).get("/does-not-exist").expect(404);

    expect(response.body.error.code).toBe(ErrorCode.NOT_FOUND);
    expect(response.body.error.requestId).toBeTypeOf("string");
  });

  it("rejects malformed JSON with the shared error shape", async () => {
    const response = await request(app)
      .post(`${API_PREFIX}/health`)
      .set("Content-Type", "application/json")
      .send("{broken")
      .expect(400);

    expect(response.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
  });
});
