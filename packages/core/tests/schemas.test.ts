import { describe, expect, it } from "vitest";
import {
  DEFAULT_TIMEOUT_MS,
  createDefaultRequestTemplate,
  requestTemplateSchema,
  validateResolvedRequest,
} from "../src/index.js";

describe("packages/core schemas and contracts", () => {
  it("creates a valid default RequestTemplate", () => {
    const template = createDefaultRequestTemplate("req-1");
    const parsed = requestTemplateSchema.safeParse(template);
    expect(parsed.success).toBe(true);
    expect(template.timeoutMs).toBe(DEFAULT_TIMEOUT_MS);
    expect(template.auth.kind).toBe("none");
    expect(template.body.kind).toBe("none");
  });

  it("accepts a valid resolved POST JSON request", () => {
    const result = validateResolvedRequest({
      runId: "run-1",
      method: "POST",
      url: "https://api.example.com/v1/orders?page=1&page=2",
      headers: [{ name: "Content-Type", value: "application/json" }],
      body: { kind: "json", content: '{"item":"book"}' },
      timeoutMs: 15_000,
    });
    expect(result.success).toBe(true);
  });

  it("rejects non-HTTP(S) protocols such as file:// and javascript:", () => {
    for (const badUrl of ["file:///etc/passwd", "javascript:alert(1)", "ftp://example.com/a"]) {
      const result = validateResolvedRequest({
        runId: "run-bad-proto",
        method: "GET",
        url: badUrl,
        headers: [],
        body: { kind: "none" },
        timeoutMs: 10_000,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects URLs containing embedded userinfo credentials", () => {
    const result = validateResolvedRequest({
      runId: "run-userinfo",
      method: "GET",
      url: "https://alice:secret@api.example.com/profile",
      headers: [],
      body: { kind: "none" },
      timeoutMs: 10_000,
    });
    expect(result.success).toBe(false);
  });

  it("rejects CR/LF header injection in header name or value", () => {
    const badValue = validateResolvedRequest({
      runId: "run-crlf-val",
      method: "GET",
      url: "https://api.example.com/health",
      headers: [{ name: "X-Test", value: "ok\r\nX-Injected: evil" }],
      body: { kind: "none" },
      timeoutMs: 10_000,
    });
    expect(badValue.success).toBe(false);

    const badName = validateResolvedRequest({
      runId: "run-crlf-name",
      method: "GET",
      url: "https://api.example.com/health",
      headers: [{ name: "X Bad", value: "ok" }],
      body: { kind: "none" },
      timeoutMs: 10_000,
    });
    expect(badName.success).toBe(false);
  });

  it("rejects GET or HEAD requests that include a body", () => {
    for (const method of ["GET", "HEAD"] as const) {
      const result = validateResolvedRequest({
        runId: `run-${method}`,
        method,
        url: "https://api.example.com/items",
        headers: [],
        body: { kind: "json", content: "{}" },
        timeoutMs: 10_000,
      });
      expect(result.success).toBe(false);
    }
  });

  it("enforces timeout bounds (1s to 120s)", () => {
    const tooShort = validateResolvedRequest({
      runId: "run-short",
      method: "GET",
      url: "https://api.example.com/items",
      headers: [],
      body: { kind: "none" },
      timeoutMs: 500,
    });
    const tooLong = validateResolvedRequest({
      runId: "run-long",
      method: "GET",
      url: "https://api.example.com/items",
      headers: [],
      body: { kind: "none" },
      timeoutMs: 300_000,
    });
    expect(tooShort.success).toBe(false);
    expect(tooLong.success).toBe(false);
  });
});
