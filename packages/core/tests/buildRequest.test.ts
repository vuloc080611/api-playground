import { describe, expect, it } from "vitest";
import {
  buildResolvedRequest,
  createDefaultRequestTemplate,
  redactUrl,
} from "../src/index.js";

describe("buildResolvedRequest & redactUrl", () => {
  it("attaches Bearer token from in-memory secrets and default Content-Type for JSON", () => {
    const tpl = createDefaultRequestTemplate("t1");
    tpl.method = "POST";
    tpl.url = "https://api.example.com/v1/orders";
    tpl.body = { kind: "json", content: '{"amount":100}' };
    tpl.auth = { kind: "bearer", secretRef: "auth:t1:bearer" };

    const res = buildResolvedRequest(tpl, { "auth:t1:bearer": "tok_secret_123" }, "run-1");
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.request.headers).toContainEqual({
      name: "Authorization",
      value: "Bearer tok_secret_123",
    });
    expect(res.request.headers).toContainEqual({
      name: "Content-Type",
      value: "application/json",
    });
  });

  it("detects conflict when both Bearer Auth and manual Authorization header are enabled", () => {
    const tpl = createDefaultRequestTemplate("t2");
    tpl.url = "https://api.example.com/me";
    tpl.headers = [{ id: "h1", name: "Authorization", value: "Bearer manual", enabled: true }];
    tpl.auth = { kind: "bearer", secretRef: "auth:t2:bearer" };

    const res = buildResolvedRequest(tpl, { "auth:t2:bearer": "tok_other" }, "run-2");
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.errors.some((e) => e.toLowerCase().includes("conflict"))).toBe(true);
  });

  it("rejects invalid JSON body before execution", () => {
    const tpl = createDefaultRequestTemplate("t3");
    tpl.method = "POST";
    tpl.url = "https://api.example.com/items";
    tpl.body = { kind: "json", content: "{bad json" };

    const res = buildResolvedRequest(tpl, {}, "run-3");
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.errors.some((e) => e.includes("Invalid JSON"))).toBe(true);
  });

  it("redacts query parameter values and userinfo from URLs", () => {
    expect(redactUrl("https://api.example.com/search?api_key=sk_123&q=hello#top")).toBe(
      "https://api.example.com/search?api_key=[REDACTED]&q=[REDACTED]#top"
    );
    expect(redactUrl("https://api.example.com/health")).toBe("https://api.example.com/health");
  });
});
