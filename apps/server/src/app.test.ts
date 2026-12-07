import { API_PREFIX, ErrorCode } from "@weave/shared";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { errorHandler } from "./common/middleware/index.js";

describe("createApp HTTP boundary", () => {
  it("allows configured corsOrigin (including comma-separated list) and rejects untrusted origins", async () => {
    const app = createApp({
      logLevel: "silent",
      corsOrigin: "https://weave.app, https://studio.weave.app",
    });

    const allowed = await request(app)
      .get(`${API_PREFIX}/health`)
      .set("Origin", "https://studio.weave.app")
      .expect(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe("https://studio.weave.app");
    expect(allowed.headers["access-control-allow-credentials"]).toBe("true");

    const blocked = await request(app)
      .get(`${API_PREFIX}/health`)
      .set("Origin", "https://evil.example")
      .expect(200);
    expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("returns 413 VALIDATION_ERROR when JSON body exceeds 1mb limit", async () => {
    const app = createApp({ logLevel: "silent" });
    const oversized = JSON.stringify({ data: "x".repeat(1_100_000) });

    const response = await request(app)
      .post(`${API_PREFIX}/health`)
      .set("Content-Type", "application/json")
      .send(oversized)
      .expect(413);

    expect(response.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(response.body.error.message).toBe("Request payload too large");
  });

  it("treats internal SyntaxError as 500 INTERNAL_ERROR rather than malformed JSON body", async () => {
    const testApp = express();
    testApp.get("/boom", () => {
      throw new SyntaxError("Internal JSON parse failure");
    });
    testApp.use(errorHandler);

    const response = await request(testApp).get("/boom").expect(500);

    expect(response.body.error.code).toBe(ErrorCode.INTERNAL_ERROR);
    expect(response.body.error.message).toBe("Internal server error");
  });
});
