import { describe, expect, it } from "vitest";
import { API_PREFIX, ErrorCode, createApiError } from "./index.js";

describe("@weave/shared", () => {
  it("exports standard API prefix", () => {
    expect(API_PREFIX).toBe("/api/v1");
  });

  it("builds structured API errors without undefined optional fields", () => {
    const minimal = createApiError(ErrorCode.UNAUTHORIZED, "Authentication required");
    expect(minimal).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });
    expect("details" in minimal.error).toBe(false);
    expect("requestId" in minimal.error).toBe(false);
  });

  it("includes details and requestId when provided", () => {
    const detailed = createApiError(ErrorCode.VALIDATION_ERROR, "Invalid input", {
      details: { field: "email" },
      requestId: "req-123",
    });
    expect(detailed).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid input",
        details: { field: "email" },
        requestId: "req-123",
      },
    });
  });

  it("omits empty or whitespace-only requestId while preserving falsy details", () => {
    const response = createApiError(ErrorCode.CONFLICT, "Already exists", {
      details: 0,
      requestId: "   ",
    });

    expect(response).toEqual({
      error: {
        code: "CONFLICT",
        message: "Already exists",
        details: 0,
      },
    });
    expect("requestId" in response.error).toBe(false);
  });
});
